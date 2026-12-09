var SpawnCharacter = pc.createScript('spawnCharacter');

SpawnCharacter.attributes.add('glbAsset', { type: 'asset', assetType: 'container' });
SpawnCharacter.attributes.add('idleAnim', { type: 'asset', assetType: 'animation' });
SpawnCharacter.attributes.add('walkAnim', { type: 'asset', assetType: 'animation' });
SpawnCharacter.attributes.add('runAnim', { type: 'asset', assetType: 'animation' });
SpawnCharacter.attributes.add('angryAnim', { type: 'asset', assetType: 'animation' });
SpawnCharacter.attributes.add('climbAnim', { type: 'asset', assetType: 'animation' });
SpawnCharacter.attributes.add('confusedAnim', { type: 'asset', assetType: 'animation' });
SpawnCharacter.attributes.add('consumeAnim', { type: 'asset', assetType: 'animation' });
SpawnCharacter.attributes.add('bodyMaterial', { type: 'asset', assetType: 'material' });
SpawnCharacter.attributes.add('weaponMaterial', { type: 'asset', assetType: 'material' });
SpawnCharacter.attributes.add('walkSpeed', { type: 'number', default: 2.5 });
SpawnCharacter.attributes.add('runSpeed', { type: 'number', default: 5.5 });

SpawnCharacter.prototype.initialize = function () {
    var character = this.glbAsset.resource.instantiateRenderEntity();
    character.name = 'PlayerCharacter';
    this.entity.addChild(character);
    this.character = character;
    this.currentState = 0;
    this.climbTimer = 0;

    // Keep keyboard focus locked onto the game canvas when clicking or entering fullscreen
    var canvas = this.app.graphicsDevice.canvas;
    canvas.setAttribute('tabindex', '0');
    canvas.focus();
    window.addEventListener('pointerdown', function () { canvas.focus(); });
    document.addEventListener('fullscreenchange', function () {
        setTimeout(function () { canvas.focus(); }, 100);
    });

    var renders = character.findComponents('render');
    if (renders[0] && this.bodyMaterial && this.bodyMaterial.resource) {
        renders[0].meshInstances.forEach(function (meshInstance) {
            meshInstance.material = this.bodyMaterial.resource;
        }, this);
    }
    if (renders[1] && this.weaponMaterial && this.weaponMaterial.resource) {
        renders[1].meshInstances.forEach(function (meshInstance) {
            meshInstance.material = this.weaponMaterial.resource;
        }, this);
    }

    // State graph with ClimbUp set to loop: false so it plays once per Spacebar press
    character.addComponent('anim', { activate: true });
    character.anim.loadStateGraph({
        layers: [{
            name: 'Base',
            states: [
                { name: 'START' },
                { name: 'Idle', speed: 1, loop: true },
                { name: 'Angry', speed: 1, loop: true },
                { name: 'ClimbUp', speed: 1, loop: false },
                { name: 'Confused', speed: 1, loop: true },
                { name: 'Consume', speed: 1, loop: true },
                { name: 'Walk', speed: 1, loop: true },
                { name: 'Run', speed: 1, loop: true }
            ],
            transitions: [
                { from: 'START', to: 'Idle' },
                { from: 'ANY', to: 'Idle', conditions: [{ parameterName: 'state', predicate: 'EQUAL_TO', value: 0 }] },
                { from: 'ANY', to: 'Angry', conditions: [{ parameterName: 'state', predicate: 'EQUAL_TO', value: 1 }] },
                { from: 'ANY', to: 'ClimbUp', conditions: [{ parameterName: 'state', predicate: 'EQUAL_TO', value: 2 }] },
                { from: 'ANY', to: 'Confused', conditions: [{ parameterName: 'state', predicate: 'EQUAL_TO', value: 3 }] },
                { from: 'ANY', to: 'Consume', conditions: [{ parameterName: 'state', predicate: 'EQUAL_TO', value: 4 }] },
                { from: 'ANY', to: 'Walk', conditions: [{ parameterName: 'state', predicate: 'EQUAL_TO', value: 5 }] },
                { from: 'ANY', to: 'Run', conditions: [{ parameterName: 'state', predicate: 'EQUAL_TO', value: 6 }] }
            ]
        }],
        parameters: {
            state: { type: 'INTEGER', value: 0 }
        }
    });

    if (this.idleAnim) character.anim.assignAnimation('Idle', this.idleAnim.resource);
    if (this.walkAnim) character.anim.assignAnimation('Walk', this.walkAnim.resource);
    if (this.runAnim) character.anim.assignAnimation('Run', this.runAnim.resource);
    if (this.angryAnim) character.anim.assignAnimation('Angry', this.angryAnim.resource);
    if (this.climbAnim) character.anim.assignAnimation('ClimbUp', this.climbAnim.resource);
    if (this.confusedAnim) character.anim.assignAnimation('Confused', this.confusedAnim.resource);
    if (this.consumeAnim) character.anim.assignAnimation('Consume', this.consumeAnim.resource);
};

SpawnCharacter.prototype.setAnimState = function (newState) {
    if (this.currentState !== newState) {
        this.currentState = newState;
        this.character.anim.setInteger('state', newState);
    }
};

SpawnCharacter.prototype.update = function (dt) {
    var kb = this.app.keyboard;

    if (this.climbTimer > 0) {
        this.climbTimer -= dt;
        if (this.climbTimer <= 0) {
            this.climbTimer = 0;
            this.setAnimState(0);
        } else {
            return;
        }
    }

    if (kb.wasPressed(pc.KEY_SPACE) && this.climbAnim && this.climbAnim.resource) {
        this.setAnimState(2);
        this.climbTimer = this.climbAnim.resource.duration || 1.2;
        return;
    }

    var camera = this.app.root.findByName('Camera');
    var forward = camera ? camera.forward.clone() : new pc.Vec3(0, 0, -1);
    forward.y = 0;
    if (forward.length() === 0) {
        forward.set(0, 0, -1);
    } else {
        forward.normalize();
    }

    var right = new pc.Vec3(-forward.z, 0, forward.x);
    var moveForward = (kb.isPressed(pc.KEY_W) || kb.isPressed(pc.KEY_UP) ? 1 : 0) -
        (kb.isPressed(pc.KEY_S) || kb.isPressed(pc.KEY_DOWN) ? 1 : 0);
    var moveRight = (kb.isPressed(pc.KEY_D) || kb.isPressed(pc.KEY_RIGHT) ? 1 : 0) -
        (kb.isPressed(pc.KEY_A) || kb.isPressed(pc.KEY_LEFT) ? 1 : 0);
    var dir = new pc.Vec3(
        forward.x * moveForward + right.x * moveRight,
        0,
        forward.z * moveForward + right.z * moveRight
    );

    if (dir.length() > 0) {
        dir.normalize();
        var running = kb.isPressed(pc.KEY_SHIFT);
        var speed = running ? this.runSpeed : this.walkSpeed;
        this.setAnimState(running ? 6 : 5);

        var pos = this.character.getPosition();
        var nextX = pc.math.clamp(pos.x + dir.x * speed * dt, -14, 14);
        var nextZ = pc.math.clamp(pos.z + dir.z * speed * dt, -14, 14);
        var rockRenders = this.app.root.findComponents('render');

        rockRenders.forEach(function (renderComponent) {
            if (renderComponent.entity.name.indexOf('SM_Rocks') === -1) return;

            renderComponent.meshInstances.forEach(function (meshInstance) {
                var aabb = meshInstance.aabb;
                if (!aabb) return;

                var halfX = aabb.halfExtents.x + 0.35;
                var halfZ = aabb.halfExtents.z + 0.35;
                var dx = nextX - aabb.center.x;
                var dz = nextZ - aabb.center.z;

                if (Math.abs(dx) < halfX && Math.abs(dz) < halfZ) {
                    var overlapX = halfX - Math.abs(dx);
                    var overlapZ = halfZ - Math.abs(dz);
                    if (overlapX < overlapZ) {
                        nextX = aabb.center.x + (dx >= 0 ? halfX : -halfX);
                    } else {
                        nextZ = aabb.center.z + (dz >= 0 ? halfZ : -halfZ);
                    }
                }
            });
        });

        pos.x = pc.math.clamp(nextX, -14, 14);
        pos.z = pc.math.clamp(nextZ, -14, 14);
        this.character.setPosition(pos);

        var targetAngle = Math.atan2(dir.x, dir.z) * pc.math.RAD_TO_DEG;
        this.character.setEulerAngles(0, targetAngle, 0);
    } else {
        if (this.currentState === 5 || this.currentState === 6) {
            this.setAnimState(0);
        }
        if (kb.wasPressed(pc.KEY_1)) this.setAnimState(1);
        if (kb.wasPressed(pc.KEY_3)) this.setAnimState(3);
        if (kb.wasPressed(pc.KEY_4)) this.setAnimState(4);
    }
};
