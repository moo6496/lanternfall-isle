// Lanternfall Isle — terrain, sea, sky, village and landmarks.
// One main island with a lantern village, three islets across the water,
// seven beacon towers on the high places. Everything procedural, no assets.

export const ISLANDS = [
  { x: 0, z: 0, r: 95, h: 26 },        // main island
  { x: -150, z: -120, r: 42, h: 15 },  // Gullwing Islet (NW)
  { x: 155, z: -95, r: 48, h: 18 },    // Ember Islet (NE)
  { x: 40, z: 175, r: 38, h: 13 },     // Pearl Islet (S)
];
export const BEACONS = [
  { x: 8, z: -38, name: 'Village Beacon' },
  { x: -52, z: 30, name: 'Pine Beacon' },
  { x: 58, z: 42, name: 'Cliff Beacon' },
  { x: -18, z: -78, name: 'North Beacon' },
  { x: -150, z: -120, name: 'Gullwing Beacon' },
  { x: 155, z: -95, name: 'Ember Beacon' },
  { x: 40, z: 175, name: 'Pearl Beacon' },
];
export const DOCK = { x: 26, z: 74 };

function noise(x, z) {
  return Math.sin(x * 0.11 + z * 0.07) * 0.55 + Math.sin(x * 0.031 - z * 0.043) * 0.9
       + Math.sin((x + z) * 0.19) * 0.28;
}
export function groundHeight(x, z) {
  let h = -7;
  for (const isl of ISLANDS) {
    const d = Math.hypot(x - isl.x, z - isl.z) / isl.r;
    if (d < 1.35) {
      const dome = Math.max(0, 1 - d * d);
      const peak = isl.h * Math.pow(dome, 1.35);
      const rough = noise(x, z) * 2.4 * Math.min(1, dome * 2.2);
      h = Math.max(h, peak + rough - 2.2);
    }
  }
  // flatten the village terrace and the dock shore so houses sit level
  const vd = Math.hypot(x - 18, z - 48);
  if (vd < 34) h = h * (vd / 34) + 5.2 * (1 - vd / 34);
  const dd = Math.hypot(x - DOCK.x, z - DOCK.z);
  if (dd < 16) h = h * (dd / 16) + 0.4 * (1 - dd / 16);
  return h;
}

const VILLAGE = [
  [4, 40, 0.4], [16, 34, -0.3], [30, 42, 0.9], [10, 56, 2.6], [26, 58, 3.4],
  [38, 52, -1.2], [-2, 50, 1.4], [20, 66, 0.1], [44, 62, 2.2], [34, 30, 0.6],
];
export const HOUSES = VILLAGE;

function makeTerrain() {
  const size = 560, seg = 150;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const sand = new THREE.Color(0xe8cf9e), grass = new THREE.Color(0x5da85c),
    meadow = new THREE.Color(0x8fbf62), rock = new THREE.Color(0x8a7f78),
    deep = new THREE.Color(0x2e6b6e), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = groundHeight(x, z);
    pos.setY(i, h);
    if (h < 0.4) c.copy(deep).lerp(sand, THREE.MathUtils.clamp((h + 4) / 4.4, 0, 1));
    else if (h < 1.6) c.copy(sand);
    else if (h < 17) c.copy(grass).lerp(meadow, 0.5 + 0.5 * Math.sin(x * 0.3 + z * 0.23));
    else c.copy(meadow).lerp(rock, THREE.MathUtils.clamp((h - 17) / 8, 0, 1));
    const shade = 0.94 + 0.06 * Math.sin(x * 1.7 + z * 2.3);
    colors[i * 3] = c.r * shade; colors[i * 3 + 1] = c.g * shade; colors[i * 3 + 2] = c.b * shade;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  mesh.receiveShadow = true;
  return mesh;
}

function makeSea() {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { uTime: { value: 0 }, uSun: { value: new THREE.Vector3(0, 0.3, -1) },
      uDeep: { value: new THREE.Color(0x1d5c86) }, uGlow: { value: new THREE.Color(0xffb36b) } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz;
      gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec3 vW; uniform float uTime; uniform vec3 uSun,uDeep,uGlow;
      void main(){ float w=sin(vW.x*0.55+uTime*1.4)*sin(vW.z*0.5-uTime*1.1);
        float sparkle=smoothstep(0.94,1.0,sin(vW.x*1.4+uTime*1.6)*sin(vW.z*1.6-uTime*1.2));
        vec3 col=uDeep*(0.82+0.18*w)+uGlow*sparkle*0.55;
        float d=length(vW.xz); float foam=smoothstep(0.92,1.0,sin(d*0.35-uTime*0.8))*0.03;
        gl_FragColor=vec4(col+foam,0.93); }`,
  });
  const sea = new THREE.Mesh(new THREE.CircleGeometry(620, 48), mat);
  sea.rotation.x = -Math.PI / 2; sea.position.y = 0;
  return sea;
}

function makeSky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uTop: { value: new THREE.Color(0x2c4a8a) }, uHorizon: { value: new THREE.Color(0xffb36b) },
      uSunDir: { value: new THREE.Vector3(0, 0.2, -1) }, uSunCol: { value: new THREE.Color(0xffd9a0) } },
    vertexShader: `varying vec3 vDir; void main(){ vDir=normalize(position);
      vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; gl_Position.z=gl_Position.w; }`,
    fragmentShader: `varying vec3 vDir; uniform vec3 uTop,uHorizon,uSunDir,uSunCol;
      void main(){ float t=clamp(vDir.y*1.6+0.22,0.0,1.0);
        vec3 col=mix(uHorizon,uTop,pow(t,0.75));
        float s=max(dot(normalize(vDir),normalize(uSunDir)),0.0);
        col+=uSunCol*(pow(s,220.0)*1.6+pow(s,10.0)*0.42);
        gl_FragColor=vec4(col,1.0); }`,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(900, 24, 16), mat);
}

function glowSprite(color, scale) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,240,210,1)'); grad.addColorStop(0.35, 'rgba(255,190,110,0.55)');
  grad.addColorStop(1, 'rgba(255,170,80,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(cv), color, transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false }));
  sp.scale.setScalar(scale);
  return sp;
}
export { glowSprite };

function seededRand(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

function makeTrees() {
  const rand = seededRand(12345), spots = [];
  for (let i = 0; i < 1600 && spots.length < 520; i++) {
    const x = (rand() - 0.5) * 460, z = (rand() - 0.5) * 460, h = groundHeight(x, z);
    if (h < 1.8 || h > 17) continue;
    if (Math.hypot(x - 18, z - 48) < 30) continue;               // keep village clear
    if (BEACONS.some(b => Math.hypot(x - b.x, z - b.z) < 9)) continue;
    spots.push([x, h, z, 0.8 + rand() * 0.9]);
  }
  const group = new THREE.Group();
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.34, 1.8, 6),
    new THREE.MeshStandardMaterial({ color: 0x7a5230, roughness: 1 }), spots.length);
  const crown = new THREE.InstancedMesh(new THREE.ConeGeometry(1.7, 4.6, 8),
    new THREE.MeshStandardMaterial({ color: 0x35854f, roughness: 1, flatShading: true }), spots.length);
  const crown2 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.15, 3.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x47a35e, roughness: 1, flatShading: true }), spots.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3();
  spots.forEach(([x, h, z, s], i) => {
    e.set(0, x * 1.3 + z, 0); q.setFromEuler(e);
    m.compose(v.set(x, h + 0.9 * s, z), q, new THREE.Vector3(s, s, s)); trunk.setMatrixAt(i, m);
    m.compose(v.set(x, h + (1.8 + 2.1) * s, z), q, new THREE.Vector3(s, s, s)); crown.setMatrixAt(i, m);
    m.compose(v.set(x, h + (1.8 + 3.9) * s, z), q, new THREE.Vector3(s, s, s)); crown2.setMatrixAt(i, m);
  });
  crown.castShadow = crown2.castShadow = true;
  group.add(trunk, crown, crown2);
  return group;
}

function makeHouse(x, z, rot) {
  const g = new THREE.Group(), y = groundHeight(x, z);
  const wallCols = [0xf3e3c2, 0xeed9b8, 0xf6ead2, 0xe9d3ae];
  const roofCols = [0xb8503c, 0x9c4a52, 0xc46a3a, 0x7d5a8c];
  const pick = Math.abs(Math.floor(x + z)) % 4;
  const base = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.6, 4.8),
    new THREE.MeshStandardMaterial({ color: wallCols[pick], roughness: 0.95 }));
  base.position.y = 1.8; base.castShadow = base.receiveShadow = true;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.5, 2.7, 4),
    new THREE.MeshStandardMaterial({ color: roofCols[pick], roughness: 0.9, flatShading: true }));
  roof.position.y = 4.95; roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.92); roof.castShadow = true;
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x6b4426, roughness: 1 }));
  door.position.set(0, 1.1, 2.46);
  g.add(base, roof, door);
  const winMat = new THREE.MeshStandardMaterial({ color: 0xffc46b, emissive: 0xffa63e, emissiveIntensity: 1.4 });
  for (const wx of [-1.8, 1.8]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1, 1.1, 0.12), winMat);
    win.position.set(wx, 2.2, 2.46); g.add(win);
    const glow = glowSprite(0xffbe78, 2.1); glow.position.set(wx, 2.2, 2.9); g.add(glow);
  }
  const beamMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 1 });
  for (const bx of [-2.45, 2.45]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.6, 0.18), beamMat);
    beam.position.set(bx, 1.8, 2.44); g.add(beam);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.3, 0.18), beamMat);
  lintel.position.set(0, 3.45, 2.44); g.add(lintel);
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.8, 0.8),
    new THREE.MeshStandardMaterial({ color: 0x9a7a68, roughness: 1 }));
  chimney.position.set(1.5, 5.4, -0.8); chimney.castShadow = true; g.add(chimney);
  const lamp = glowSprite(0xffc98a, 2.0); lamp.position.set(1.1, 2.7, 2.8); g.add(lamp);
  g.position.set(x, y, z); g.rotation.y = rot;
  return g;
}

function makeBeacon(b) {
  const g = new THREE.Group(), y = groundHeight(b.x, b.z);
  const stone = new THREE.MeshStandardMaterial({ color: 0xb3a48f, roughness: 1, flatShading: true });
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.3, 9, 8), stone);
  tower.position.y = 4.5; tower.castShadow = true;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.8, 0.8, 8), stone);
  rim.position.y = 9.2;
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.25),
    new THREE.MeshStandardMaterial({ color: 0x8fb7c9, emissive: 0x2c4a5e, emissiveIntensity: 0.5,
      roughness: 0.25, flatShading: true }));
  crystal.position.y = 11;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.7, 90, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.y = 11 + 45;
  const glow = glowSprite(0xffcf92, 9); glow.position.y = 11; glow.material.opacity = 0;
  const light = new THREE.PointLight(0xffbe78, 0, 42, 1.6); light.position.y = 11.5;
  g.add(tower, rim, crystal, beam, glow, light);
  g.position.set(b.x, y, b.z);
  return { group: g, crystal, beam, glow, light, x: b.x, z: b.z, y: y + 11, name: b.name, lit: false };
}

function makeDockAndBoat() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a6238, roughness: 1 });
  for (let i = 0; i < 7; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.22, 1.7), wood);
    plank.position.set(DOCK.x, 0.75, DOCK.z + i * 1.75); plank.receiveShadow = true; g.add(plank);
  }
  for (const [px, pz] of [[-1.5, 0], [1.5, 0], [-1.5, 9], [1.5, 9]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.4, 6), wood);
    post.position.set(DOCK.x + px, 0.2, DOCK.z + pz); g.add(post);
  }
  const boat = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 0.7, 5.6, 8),
    new THREE.MeshStandardMaterial({ color: 0xa85f36, roughness: 0.9, flatShading: true }));
  hull.rotation.x = Math.PI / 2; hull.scale.set(0.62, 1, 0.52);
  hull.position.y = 0.45; hull.castShadow = true;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 5.4, 6), wood);
  mast.position.y = 3;
  const sailShape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, 4.4), new THREE.Vector2(2.9, 0.4)]);
  const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape),
    new THREE.MeshStandardMaterial({ color: 0xfff3da, side: THREE.DoubleSide, roughness: 0.9 }));
  sail.position.set(0.12, 1, 0); sail.castShadow = true;
  const lantern = glowSprite(0xffc98a, 3); lantern.position.set(0, 5.6, 0);
  boat.add(hull, mast, sail, lantern);
  boat.position.set(DOCK.x + 4.6, 0, DOCK.z + 8);
  g.add(boat);
  return { group: g, boat };
}

function makePathLanterns() {
  // a dotted route of small lantern posts from the dock through the village to beacon 1
  const g = new THREE.Group();
  const pts = [[26, 72], [24, 62], [20, 54], [16, 46], [14, 36], [12, 24], [10, 10], [9, -6], [8, -22], [8, -34]];
  const postMat = new THREE.MeshStandardMaterial({ color: 0x5d4630, roughness: 1 });
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffab4e, emissiveIntensity: 1.8 });
  for (const [x, z] of pts) {
    const y = groundHeight(x, z);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.3, 6), postMat);
    post.position.set(x, y + 1.15, z);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), bulbMat);
    bulb.position.set(x, y + 2.45, z);
    const glow = glowSprite(0xffc98a, 1.2); glow.position.copy(bulb.position);
    g.add(post, bulb, glow);
  }
  return g;
}

function makeStars() {
  const n = 700, posArr = new Float32Array(n * 3), rand = seededRand(777);
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, e = Math.asin(rand() * 0.96 + 0.04), r = 820;
    posArr[i * 3] = Math.cos(a) * Math.cos(e) * r;
    posArr[i * 3 + 1] = Math.sin(e) * r;
    posArr[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  const stars = new THREE.Points(geo, new THREE.PointsMaterial({
    color: 0xfff4dc, size: 3.4, sizeAttenuation: false, transparent: true, opacity: 0, fog: false,
    map: glowSprite(0xffffff, 1).material.map, depthWrite: false }));
  return stars;
}

function makeFireflies() {
  const n = 130, posArr = new Float32Array(n * 3), rand = seededRand(4242);
  for (let i = 0; i < n; i++) {
    const x = (rand() - 0.5) * 240, z = (rand() - 0.5) * 240;
    posArr[i * 3] = x; posArr[i * 3 + 1] = Math.max(1.2, groundHeight(x, z)) + 1 + rand() * 3;
    posArr[i * 3 + 2] = z;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({
    color: 0xffd98a, size: 0.9, transparent: true, opacity: 0,
    map: glowSprite(0xffffff, 1).material.map,
    blending: THREE.AdditiveBlending, depthWrite: false }));
}

function makeSkyLanterns() {
  // drifting paper lanterns over the village and shore — the dusk signature shot
  const n = 90, posArr = new Float32Array(n * 3), rand = seededRand(2026);
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, r = 25 + rand() * 150;
    posArr[i * 3] = Math.cos(a) * r + 10;
    posArr[i * 3 + 1] = 16 + rand() * 42;
    posArr[i * 3 + 2] = Math.sin(a) * r;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({
    color: 0xffb36b, size: 2.6, transparent: true, opacity: 0,
    map: glowSprite(0xffffff, 1).material.map,
    blending: THREE.AdditiveBlending, depthWrite: false }));
}

function makeDetail() {
  const g = new THREE.Group(), rand = seededRand(98765);
  const dummy = new THREE.Object3D();
  const scatter = (count, ok) => {
    const pts = [];
    for (let i = 0; i < count * 8 && pts.length < count; i++) {
      const x = (rand() - 0.5) * 420, z = (rand() - 0.5) * 420, h = groundHeight(x, z);
      if (ok(x, z, h)) pts.push([x, h, z]);
    }
    return pts;
  };
  // rocks
  const rocks = scatter(240, (x, z, h) => h > 0.8 && h < 20);
  const rockMesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.7, 0),
    new THREE.MeshStandardMaterial({ color: 0x8d8378, roughness: 1, flatShading: true }), rocks.length);
  rocks.forEach(([x, h, z], i) => {
    dummy.position.set(x, h + 0.15, z); dummy.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    const s = 0.4 + rand() * 1.5; dummy.scale.set(s, s * 0.7, s); dummy.updateMatrix();
    rockMesh.setMatrixAt(i, dummy.matrix);
  });
  rockMesh.castShadow = true; g.add(rockMesh);
  // round-canopy trees mixed with the pines
  const rounds = scatter(150, (x, z, h) => h > 1.8 && h < 16 && Math.hypot(x - 18, z - 48) > 26);
  const canopy = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.9, 1),
    new THREE.MeshStandardMaterial({ color: 0x5d9c4e, roughness: 1, flatShading: true }), rounds.length);
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.32, 2.2, 6),
    new THREE.MeshStandardMaterial({ color: 0x7a5230, roughness: 1 }), rounds.length);
  rounds.forEach(([x, h, z], i) => {
    const s = 0.8 + rand() * 0.9;
    dummy.rotation.set(0, rand() * 3, 0); dummy.scale.setScalar(s);
    dummy.position.set(x, h + 1.1 * s, z); dummy.updateMatrix(); trunks.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, h + 3.4 * s, z); dummy.scale.set(s, s * 0.85, s); dummy.updateMatrix();
    canopy.setMatrixAt(i, dummy.matrix);
  });
  canopy.castShadow = true; g.add(canopy, trunks);
  // flower patches + grass tufts
  for (const [col, n, size] of [[0xff8fab, 260, 0.16], [0xffd166, 220, 0.15], [0xf6f0ff, 160, 0.14], [0x77b255, 700, 0.3]]) {
    const pts = scatter(n, (x, z, h) => h > 1.6 && h < 17);
    const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(size, 0),
      new THREE.MeshStandardMaterial({ color: col, roughness: 1, flatShading: true }), pts.length);
    pts.forEach(([x, h, z], i) => {
      dummy.position.set(x, h + size * 0.8, z); dummy.rotation.set(0, rand() * 3, 0);
      dummy.scale.set(1, 1.5, 1); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
    });
    g.add(mesh);
  }
  // dirt path discs: dock -> village -> beacon
  const pathMat = new THREE.MeshStandardMaterial({ color: 0xc9a06b, roughness: 1 });
  const route = [[26, 74], [24, 64], [21, 56], [18, 48], [15, 38], [13, 26], [11, 12], [9, -4], [8, -20], [8, -34]];
  for (let s = 0; s < route.length - 1; s++) {
    const [ax, az] = route[s], [bx, bz] = route[s + 1];
    for (let t = 0; t < 1; t += 0.12) {
      const x = ax + (bx - ax) * t + (rand() - 0.5) * 1.2, z = az + (bz - az) * t + (rand() - 0.5) * 1.2;
      const disc = new THREE.Mesh(new THREE.CircleGeometry(1.5 + rand(), 10), pathMat);
      disc.rotation.x = -Math.PI / 2; disc.position.set(x, groundHeight(x, z) + 0.06, z);
      disc.receiveShadow = true; g.add(disc);
    }
  }
  // fences, crates, barrels, stalls around the village
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a6238, roughness: 1 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 1 });
  for (const [x, z, r] of HOUSES) {
    const y = groundHeight(x, z), house = new THREE.Group();
    for (let i = -2; i <= 2; i++) {
      if (i === 0) continue;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1, 0.14), darkWood);
      post.position.set(i * 1.3, 0.5, 4.4); house.add(post);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.12, 0.1), wood);
    rail.position.set(0, 0.82, 4.4); house.add(rail);
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), wood);
    crate.position.set(3.1, 0.45, 2.6); crate.rotation.y = rand(); crate.castShadow = true; house.add(crate);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.95, 10), darkWood);
    barrel.position.set(-3.1, 0.48, 2.4); barrel.castShadow = true; house.add(barrel);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, 1.6),
      new THREE.MeshStandardMaterial({ color: [0xc4554d, 0x4d7dc4, 0x53a06b, 0xd9a441][Math.abs(Math.floor(x)) % 4], roughness: 0.9 }));
    awning.position.set(0, 2.9, 3.1); awning.rotation.x = 0.35; house.add(awning);
    house.position.set(x, y, z); house.rotation.y = r; g.add(house);
  }
  // lantern strings across the village centre
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffab4e, emissiveIntensity: 2 });
  const stringPairs = [[[4, 40], [16, 34]], [[16, 34], [30, 42]], [[10, 56], [26, 58]], [[26, 58], [38, 52]], [[16, 34], [20, 66]]];
  for (const [[ax, az], [bx, bz]] of stringPairs) {
    const ay = groundHeight(ax, az) + 6.4, by = groundHeight(bx, bz) + 6.4;
    for (let t = 0.08; t < 1; t += 0.09) {
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      const y = ay + (by - ay) * t - Math.sin(t * Math.PI) * 1.5;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), bulbMat);
      bulb.scale.y = 1.2; bulb.position.set(x, y, z); g.add(bulb);
      
    }
  }
  return g;
}

export function buildWorld(scene) {
  const sky = makeSky(), sea = makeSea(), stars = makeStars(), fireflies = makeFireflies();
  const skyLanterns = makeSkyLanterns();
  scene.add(sky, sea, stars, fireflies, skyLanterns, makeTerrain(), makeTrees(), makePathLanterns(), makeDetail());
  for (const [x, z, r] of HOUSES) scene.add(makeHouse(x, z, r));
  const beacons = BEACONS.map(b => { const bc = makeBeacon(b); scene.add(bc.group); return bc; });
  const { group, boat } = makeDockAndBoat(); scene.add(group);
  return { sky, sea, stars, fireflies, skyLanterns, beacons, boat };
}
