// Lanternfall Isle — dog movement: run, jump, glide, swim and sail.
// Third-person camera with mouse-drag look; touch joystick supported.

import { groundHeight } from './world.js';

export class Player {
  constructor(dog) {
    this.dog = dog;
    this.pos = new THREE.Vector3(24, 0, 66);
    this.vel = new THREE.Vector3();
    this.heading = Math.PI;           // facing the village / north
    this.camYaw = Math.PI; this.camPitch = 0.34; this.camDist = 15;
    this.grounded = true; this.gliding = false; this.sailing = false;
    this.keys = {}; this.trot = 0; this.boatHeading = Math.PI;
    this.touchVec = null; this.touchJump = false;
    this.bindInput();
  }
  bindInput() {
    addEventListener('keydown', e => {
      this.keys[e.code] = true;
      if (e.code === 'Space') e.preventDefault();
    });
    addEventListener('keyup', e => { this.keys[e.code] = false; });
    let dragging = false, lx = 0, ly = 0;
    const el = document.getElementById('scene');
    el.addEventListener('pointerdown', e => { dragging = true; lx = e.clientX; ly = e.clientY; });
    addEventListener('pointerup', () => { dragging = false; });
    addEventListener('pointermove', e => {
      if (!dragging) return;
      this.camYaw -= (e.clientX - lx) * 0.0052;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + (e.clientY - ly) * 0.004, 0.06, 1.15);
      lx = e.clientX; ly = e.clientY;
    });
    addEventListener('wheel', e => {
      this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.02, 8, 30);
    }, { passive: true });
    // touch joystick
    const stick = document.getElementById('stick'), nub = document.getElementById('nub');
    let sid = null;
    stick.addEventListener('pointerdown', e => { sid = e.pointerId; stick.setPointerCapture(sid); });
    stick.addEventListener('pointermove', e => {
      if (e.pointerId !== sid) return;
      const r = stick.getBoundingClientRect();
      let dx = (e.clientX - r.left - 56) / 44, dy = (e.clientY - r.top - 56) / 44;
      const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
      this.touchVec = { x: dx, y: dy };
      nub.style.left = 36 + dx * 34 + 'px'; nub.style.top = 36 + dy * 34 + 'px';
    });
    const endStick = () => { sid = null; this.touchVec = null; nub.style.left = '36px'; nub.style.top = '36px'; };
    stick.addEventListener('pointerup', endStick); stick.addEventListener('pointercancel', endStick);
    const jump = document.getElementById('btnJump');
    jump.addEventListener('pointerdown', () => { this.touchJump = true; });
    jump.addEventListener('pointerup', () => { this.touchJump = false; });
  }
  get jumpHeld() { return this.keys.Space || this.touchJump; }
  inputVector() {
    let x = 0, z = 0;
    if (this.keys.KeyW || this.keys.ArrowUp) z -= 1;
    if (this.keys.KeyS || this.keys.ArrowDown) z += 1;
    if (this.keys.KeyA || this.keys.ArrowLeft) x -= 1;
    if (this.keys.KeyD || this.keys.ArrowRight) x += 1;
    if (this.touchVec) { x += this.touchVec.x; z += this.touchVec.y; }
    const m = Math.hypot(x, z);
    if (m > 1) { x /= m; z /= m; }
    return { x, z, mag: Math.min(1, m) };
  }
  update(dt, boat) {
    const input = this.inputVector();
    const sprint = this.keys.ShiftLeft || this.keys.ShiftRight;
    if (this.sailing) return this.updateSail(dt, input, boat);
    const groundY = groundHeight(this.pos.x, this.pos.z);
    const inWater = groundY < -0.6 && this.pos.y < 0.4;
    // desired move direction in camera space
    const sin = Math.sin(this.camYaw), cos = Math.cos(this.camYaw);
    const mx = input.x * cos - input.z * sin, mz = -input.x * sin - input.z * cos;
    const speed = inWater ? 4.2 : (sprint ? 13.5 : 8.6);
    if (input.mag > 0.08) {
      const targetHeading = Math.atan2(mx, mz);
      let diff = targetHeading - this.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.heading += diff * Math.min(1, dt * (this.gliding ? 2.2 : 10));
      const accel = this.grounded ? 42 : 14;
      this.vel.x += Math.sin(this.heading) * speed * input.mag * dt * (accel / speed);
      this.vel.z += Math.cos(this.heading) * speed * input.mag * dt * (accel / speed);
    }
    const hSpeed = Math.hypot(this.vel.x, this.vel.z);
    const cap = this.gliding ? 17 : speed * 1.12;
    if (hSpeed > cap) { this.vel.x *= cap / hSpeed; this.vel.z *= cap / hSpeed; }
    if (this.grounded && input.mag < 0.08) { this.vel.x *= Math.pow(0.001, dt); this.vel.z *= Math.pow(0.001, dt); }

    // vertical: gravity, jump, glide
    this.gliding = false;
    if (!this.grounded) {
      this.vel.y -= 26 * dt;
      if (this.jumpHeld && this.vel.y < 1.5 && this.pos.y > groundY + 2.2) {
        this.gliding = true;
        this.vel.y = Math.max(this.vel.y, -2.6);
        const fwd = 15.5;
        this.vel.x += (Math.sin(this.heading) * fwd - this.vel.x) * dt * 1.6;
        this.vel.z += (Math.cos(this.heading) * fwd - this.vel.z) * dt * 1.6;
      }
    } else if (this.jumpHeld && !this._jumpLatch) {
      this.vel.y = 10.5; this.grounded = false; this._jumpLatch = true;
    }
    if (!this.jumpHeld) this._jumpLatch = false;

    this.pos.addScaledVector(this.vel, dt);
    const gy = Math.max(groundHeight(this.pos.x, this.pos.z), inWater ? -0.35 : -99);
    if (this.pos.y <= gy) {
      this.pos.y = gy; this.vel.y = 0; this.grounded = true;
    } else if (this.pos.y > gy + 0.05) this.grounded = false;
    this.pos.x = THREE.MathUtils.clamp(this.pos.x, -270, 270);
    this.pos.z = THREE.MathUtils.clamp(this.pos.z, -270, 270);
    this.animateDog(dt, hSpeed, inWater);
  }
  updateSail(dt, input, boat) {
    const turn = -input.x * 1.15, thrust = -input.z;
    this.boatHeading += turn * dt * (0.4 + Math.abs(this.boatSpeed || 0) / 14);
    this.boatSpeed = THREE.MathUtils.clamp((this.boatSpeed || 0) + thrust * 9 * dt, -3.5, 15);
    this.boatSpeed *= Math.pow(0.55, dt);
    boat.position.x += Math.sin(this.boatHeading) * this.boatSpeed * dt;
    boat.position.z += Math.cos(this.boatHeading) * this.boatSpeed * dt;
    boat.position.x = THREE.MathUtils.clamp(boat.position.x, -275, 275);
    boat.position.z = THREE.MathUtils.clamp(boat.position.z, -275, 275);
    // soft shore stop: nose into shallow water slows the boat
    const bowH = groundHeight(boat.position.x + Math.sin(this.boatHeading) * 4,
      boat.position.z + Math.cos(this.boatHeading) * 4);
    if (bowH > -0.4) this.boatSpeed *= Math.pow(0.02, dt);
    boat.position.y = Math.sin(performance.now() * 0.0011) * 0.14;
    boat.rotation.set(Math.sin(performance.now() * 0.0009) * 0.03, this.boatHeading,
      Math.sin(performance.now() * 0.0013) * 0.045 - turn * 0.05);
    this.pos.copy(boat.position); this.pos.y += 1.15;
    this.heading = this.boatHeading;
    this.animateDog(dt, 0, false);
  }
  animateDog(dt, hSpeed, inWater) {
    const d = this.dog, g = d.group;
    g.position.copy(this.pos);
    g.rotation.y = this.heading;
    const running = this.grounded && hSpeed > 1 && !this.sailing;
    this.trot += dt * (running ? hSpeed * 1.55 : 2);
    d.legs.forEach((leg, i) => {
      const phase = (i === 0 || i === 3) ? 0 : Math.PI;
      leg.rotation.x = running ? Math.sin(this.trot + phase) * 0.75
        : (this.gliding ? 0.55 : Math.sin(this.trot + phase) * 0.04);
    });
    g.position.y += running ? Math.abs(Math.sin(this.trot)) * 0.14 : Math.sin(this.trot) * 0.02;
    g.rotation.x = this.gliding ? 0.34 : (inWater ? -0.12 : 0);
    d.tail.rotation.y = Math.sin(this.trot * (running ? 1 : 2.4)) * 0.4;
    d.head.rotation.x = this.gliding ? -0.3 : Math.sin(this.trot * 0.5) * 0.05;
    for (const w of d.wings) {
      w.visible = this.gliding;
      if (this.gliding) w.rotation.z = Math.sin(performance.now() * 0.006) * 0.07;
    }
  }
  updateCamera(camera, dt) {
    const dist = this.sailing ? this.camDist + 7 : this.camDist;
    const tx = this.pos.x - Math.sin(this.camYaw) * Math.cos(this.camPitch) * dist;
    const tz = this.pos.z - Math.cos(this.camYaw) * Math.cos(this.camPitch) * dist;
    let ty = this.pos.y + 2.2 + Math.sin(this.camPitch) * dist;
    ty = Math.max(ty, groundHeight(tx, tz) + 1.6, 1.8);
    const k = 1 - Math.pow(0.0001, dt);
    camera.position.x += (tx - camera.position.x) * k;
    camera.position.y += (ty - camera.position.y) * k;
    camera.position.z += (tz - camera.position.z) * k;
    camera.lookAt(this.pos.x, this.pos.y + 2.4, this.pos.z);
  }
}
