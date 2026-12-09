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

    // Apply colors
    var renders = character.findComponents('render');
    renders.forEach(function (renderComp, index) {
        var mat = (index === 0) ? this.bodyMaterial.resource : this.weaponMaterial.resource;
        renderComp.meshInstances.forEach(function (mi) {
            mi.material = mat;
        });
    }, this);

    // State graph with ClimbUp set to loop: false so it plays once per Spacebar press
    character.addComponent('anim', { activate: true });
    character.anim.loadStateGraph({
        layers: [{
            name: 'Base',
            states: [
                { name: 'START' },
                { name: 'Idle', speed: 1, loop: true },
                { name: 'Walk', speed: 1, loop: true },
                { name: 'Run', speed: 1, loop: true },
                { name: 'Angry', speed: 1, loop: true },
                { name: 'ClimbUp', speed: 1, loop: false },
                { name: 'Confused', speed: 1, loop: true },
                { name: 'Consume', speed: 1, loop: true }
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

    // Trigger ClimbUp when Spacebar is pressed (works while standing, walking, or running)
    if (kb.wasPressed(pc.KEY_SPACE) && this.climbAnim) {
        this.setAnimState(2);
        this.climbTimer = this.climbAnim.resource.duration || 1.2;
        return;
    }

    // Wait for ClimbUp animation to finish before returning to normal movement
    if (this.climbTimer > 0) {
        this.climbTimer -= dt;
        if (this.climbTimer  0) {
                var aabb = rc.meshInstances[0].aabb;
                var halfX = aabb.halfExtents.x + 0.35;
                var halfZ = aabb.halfExtents.z + 0.35;
                var cx = aabb.center.x;
                var cz = aabb.center.z;

                var dx = nextX - cx;
                var dz = nextZ - cz;

                if (Math.abs(dx) < halfX && Math.abs(dz) < halfZ) {
                    var overlapX = halfX - Math.abs(dx);
                    var overlapZ = halfZ - Math.abs(dz);
                    if (overlapX < overlapZ) {
                        nextX = cx + (dx >= 0 ? halfX : -halfX);
                    } else {
                        nextZ = cz + (dz >= 0 ? halfZ : -halfZ);
                    }
                }
            }
        });

        pos.x = nextX;
        pos.z = nextZ;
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
