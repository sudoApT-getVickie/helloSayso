var OrbitCamera = pc.createScript('orbitCamera');

OrbitCamera.attributes.add('distance', { type: 'number', default: 4 });
OrbitCamera.attributes.add('targetY', { type: 'number', default: 1 });
OrbitCamera.attributes.add('sensitivity', { type: 'number', default: 0.3 });

OrbitCamera.prototype.initialize = function () {
    this.yaw = 0;
    this.pitch = 15;
    this.dragging = false;

    this.app.mouse.on(pc.EVENT_MOUSEDOWN, function (e) {
        if (e.button === pc.MOUSEBUTTON_LEFT) this.dragging = true;
    }, this);

    this.app.mouse.on(pc.EVENT_MOUSEUP, function (e) {
        if (e.button === pc.MOUSEBUTTON_LEFT) this.dragging = false;
    }, this);

    this.app.mouse.on(pc.EVENT_MOUSEMOVE, function (e) {
        if (this.dragging) {
            this.yaw -= e.dx * this.sensitivity;
            this.pitch = pc.math.clamp(this.pitch + e.dy * this.sensitivity, -10, 80);
        }
    }, this);

    this.app.mouse.on(pc.EVENT_MOUSEWHEEL, function (e) {
        this.distance = pc.math.clamp(this.distance - e.wheelDelta * 0.4, 1.5, 15);
    }, this);
};

OrbitCamera.prototype.update = function () {
    var player = this.app.root.findByName('PlayerCharacter');
    var tx = player ? player.getPosition().x : 0;
    var tz = player ? player.getPosition().z : 0;

    var radYaw = this.yaw * pc.math.DEG_TO_RAD;
    var radPitch = this.pitch * pc.math.DEG_TO_RAD;

    var x = tx + this.distance * Math.cos(radPitch) * Math.sin(radYaw);
    var y = this.targetY + this.distance * Math.sin(radPitch);
    var z = tz + this.distance * Math.cos(radPitch) * Math.cos(radYaw);

    this.entity.setPosition(x, y, z);
    this.entity.lookAt(tx, this.targetY, tz);
};

