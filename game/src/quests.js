// Lanternfall Isle — quest chain, beacon lighting, dialogue and the atlas map.

import { BEACONS, ISLANDS, groundHeight } from './world.js';

export const QUESTS = [
  'Talk to Elder Maro by the dock',
  'Follow the lantern posts — light the Village Beacon',
  'Light the Pine Beacon in the west woods',
  'Light the Cliff Beacon on the sunrise side',
  'Glide or climb to the North Beacon',
  'Sail west — light the Gullwing Beacon',
  'Sail east — light the Ember Beacon',
  'Sail south — light the Pearl Beacon',
  'All seven beacons burn. The island sleeps safe. 🏮',
];

export class QuestLog {
  constructor(beacons) {
    this.beacons = beacons;
    this.step = 0;
    this.litCount = 0;
    this.questEl = document.getElementById('questText');
    this.countEl = document.getElementById('beaconCount');
    this.toastEl = document.getElementById('toast');
    this.dlgEl = document.getElementById('dialogue');
    this.dlgTimer = 0;
  }
  get target() {
    if (this.step === 0) return { x: 22, z: 68 };
    const idx = Math.min(this.step - 1, 6);
    return BEACONS[idx];
  }
  advance(toStep) {
    if (toStep <= this.step) return;
    this.step = toStep;
    this.questEl.textContent = QUESTS[this.step];
  }
  toast(big, small) {
    this.toastEl.innerHTML = `${big}<small>${small || ''}</small>`;
    this.toastEl.style.opacity = 1;
    clearTimeout(this._toastT);
    this._toastT = setTimeout(() => { this.toastEl.style.opacity = 0; }, 3400);
  }
  say(name, lines) {
    document.getElementById('dlgName').textContent = name;
    document.getElementById('dlgText').textContent = lines.join(' ');
    this.dlgEl.style.display = 'block';
    this.dlgTimer = 7;
  }
  update(dt) {
    if (this.dlgTimer > 0) {
      this.dlgTimer -= dt;
      if (this.dlgTimer <= 0) this.dlgEl.style.display = 'none';
    }
    for (const b of this.beacons) {
      if (!b.lit) continue;
      b.crystal.rotation.y += dt * 1.2;
      b.crystal.position.y = 11 + Math.sin(performance.now() * 0.0016 + b.x) * 0.22;
    }
  }
  lightBeacon(b) {
    if (b.lit) return false;
    b.lit = true;
    this.litCount++;
    b.crystal.material.color.set(0xffd9a0);
    b.crystal.material.emissive.set(0xff9a3e);
    b.crystal.material.emissiveIntensity = 2.2;
    b.beam.material.opacity = 0.34;
    b.glow.material.opacity = 0.95;
    b.light.intensity = 2.4;
    this.countEl.textContent = `🏮 ${this.litCount} / 7 beacons lit`;
    const idx = this.beacons.indexOf(b);
    if (this.litCount === 7) {
      this.advance(8);
      this.toast('✦ ALL SEVEN BEACONS LIT ✦', 'Lanternfall Isle sleeps safe — dawn is coming');
    } else {
      this.toast(`🏮 ${b.name} lit`, `${this.litCount} of 7 — ${7 - this.litCount} to go`);
      if (idx + 2 > this.step) this.advance(idx + 2);
    }
    return true;
  }
}

// The atlas: parchment map that matches the world, with the dashed quest route.
export function drawMap(canvas, player, beacons, target) {
  const g = canvas.getContext('2d'), W = canvas.width;
  const scale = W / 520, cx = W / 2, cy = W / 2;
  const px = x => cx + x * scale, pz = z => cy + z * scale;
  const seaGrad = g.createRadialGradient(cx, cy, 40, cx, cy, W * 0.72);
  seaGrad.addColorStop(0, '#2a6a9c'); seaGrad.addColorStop(1, '#173d63');
  g.fillStyle = seaGrad; g.fillRect(0, 0, W, W);
  // island shapes sampled from the real heightfield
  for (const isl of ISLANDS) {
    g.beginPath();
    for (let a = 0; a <= 64; a++) {
      const t = a / 64 * Math.PI * 2;
      let lo = 0, hi = isl.r * 1.5;
      for (let i = 0; i < 18; i++) {
        const mid = (lo + hi) / 2;
        if (groundHeight(isl.x + Math.cos(t) * mid, isl.z + Math.sin(t) * mid) > 0.3) lo = mid; else hi = mid;
      }
      const X = px(isl.x + Math.cos(t) * lo), Y = pz(isl.z + Math.sin(t) * lo);
      a === 0 ? g.moveTo(X, Y) : g.lineTo(X, Y);
    }
    g.closePath();
    g.fillStyle = '#7fb85e'; g.fill();
    g.strokeStyle = '#e8cf9e'; g.lineWidth = 5; g.stroke();
    g.strokeStyle = 'rgba(70,110,60,0.8)'; g.lineWidth = 1.6; g.stroke();
  }
  g.textAlign = 'center';
  const label = (text, x, y, font) => {
    g.font = font; g.lineWidth = 4; g.strokeStyle = 'rgba(23,50,80,0.85)';
    g.strokeText(text, x, y); g.fillStyle = '#fff7e6'; g.fillText(text, x, y);
  };
  label('LANTERNFALL ISLE', px(0), pz(-58), '700 21px Georgia,serif');
  label('Gullwing', px(-150), pz(-156), 'italic 600 17px Georgia,serif');
  label('Ember', px(155), pz(-132), 'italic 600 17px Georgia,serif');
  label('Pearl', px(40), pz(136), 'italic 600 17px Georgia,serif');
  label('Lantern Village', px(20), pz(92), 'italic 600 16px Georgia,serif');
  // compass
  g.save(); g.translate(W - 52, 56);
  g.beginPath(); g.arc(0, 0, 26, 0, 7); g.fillStyle = 'rgba(255,247,230,0.14)'; g.fill();
  g.strokeStyle = 'rgba(255,214,150,0.8)'; g.lineWidth = 1.6; g.stroke();
  g.beginPath(); g.moveTo(0, -20); g.lineTo(6, 6); g.lineTo(0, 1); g.lineTo(-6, 6); g.closePath();
  g.fillStyle = '#ffd696'; g.fill();
  g.font = '700 15px Georgia,serif'; g.fillStyle = '#fff7e6'; g.fillText('N', 0, -30);
  g.restore();
  // full quest route chain across all seven beacons, then the live leg brighter
  g.strokeStyle = 'rgba(255,214,150,0.45)'; g.lineWidth = 2.4; g.setLineDash([7, 7]);
  g.beginPath();
  BEACONS.forEach((b, i) => i === 0 ? g.moveTo(px(b.x), pz(b.z)) : g.lineTo(px(b.x), pz(b.z)));
  g.stroke(); g.setLineDash([]);
  if (target) {
    g.strokeStyle = '#ffd696'; g.lineWidth = 3; g.setLineDash([9, 8]);
    g.beginPath(); g.moveTo(px(player.x), pz(player.z)); g.lineTo(px(target.x), pz(target.z)); g.stroke();
    g.setLineDash([]);
  }
  for (const b of beacons) {
    g.beginPath(); g.arc(px(b.x), pz(b.z), 8, 0, 7);
    g.fillStyle = b.lit ? '#ffb84e' : 'rgba(200,215,230,0.85)'; g.fill();
    g.strokeStyle = '#5d4630'; g.lineWidth = 2; g.stroke();
    g.font = '15px Georgia,serif'; g.fillText('🏮', px(b.x), pz(b.z) - 13);
  }
  // player arrow
  g.save(); g.translate(px(player.x), pz(player.z)); g.rotate(-player.heading + Math.PI);
  g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 10); g.lineTo(0, 4); g.lineTo(-9, 10); g.closePath();
  g.fillStyle = '#fff7e6'; g.fill(); g.strokeStyle = '#b8503c'; g.lineWidth = 2.5; g.stroke();
  g.restore();
  g.fillStyle = 'rgba(255,247,230,0.9)'; g.font = 'italic 15px Georgia,serif';
  g.fillText('the atlas — M to close', cx, W - 18);
}
