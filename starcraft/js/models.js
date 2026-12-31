// Procedural low-poly models. Every unit, structure and resource is built from primitives.
import * as THREE from '../vendor/three.module.min.js';

const std = (color, metalness, roughness, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness, flatShading: true, ...extra });

export const MAT = {
  armor: std(0xa9b8c8, 0.65, 0.36),
  armorDark: std(0x263448, 0.6, 0.42),
  armorDeep: std(0x151f2f, 0.55, 0.5),
  steel: std(0x5a6b7e, 0.75, 0.32),
  orange: std(0xf27b3f, 0.35, 0.42, { emissive: 0x431605, emissiveIntensity: 0.55 }),
  cyan: std(0x8ff3ff, 0.2, 0.3, { emissive: 0x33d6ff, emissiveIntensity: 2.2 }),
  cyanSoft: std(0x2b7f9e, 0.3, 0.35, { emissive: 0x0b5f80, emissiveIntensity: 0.9 }),
  glass: std(0x0e2c40, 0.85, 0.15, { emissive: 0x0d5b7d, emissiveIntensity: 0.75 }),
  carapace: std(0x35204f, 0.25, 0.58),
  carapaceLight: std(0x653688, 0.2, 0.52),
  flesh: std(0x7c2f68, 0.15, 0.66),
  fleshBright: std(0xa53e82, 0.15, 0.55, { emissive: 0x43102f, emissiveIntensity: 0.6 }),
  magenta: std(0xff74dc, 0.15, 0.3, { emissive: 0xff26c8, emissiveIntensity: 2.1 }),
  acid: std(0xc4ff5a, 0.15, 0.3, { emissive: 0x7bff28, emissiveIntensity: 1.9 }),
  acidDark: std(0x47731f, 0.25, 0.5, { emissive: 0x244d0e, emissiveIntensity: 0.7 }),
  crystal: std(0x7de9ff, 0.15, 0.16, { emissive: 0x15b8ea, emissiveIntensity: 1.65, transparent: true, opacity: 0.94 }),
  crystalCore: std(0xd7fbff, 0.1, 0.1, { emissive: 0x8ff4ff, emissiveIntensity: 2.8 }),
  rock: std(0x505c6c, 0.12, 0.9),
  rockDark: std(0x252d3b, 0.15, 0.92),
  gold: std(0xffc24d, 0.4, 0.35, { emissive: 0xd67a12, emissiveIntensity: 1.35 }),
  smoke: new THREE.MeshBasicMaterial({ color: 0x0a1524, transparent: true, opacity: 0.35 })
};

const glowCanvas = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.22, 'rgba(255,255,255,0.65)');
  grd.addColorStop(0.55, 'rgba(255,255,255,0.18)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  return c;
})();

export function glow(color, size, opacity = 0.85) {
  const tex = new THREE.CanvasTexture(glowCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const s = new THREE.Sprite(mat);
  s.scale.set(size, size, 1);
  return s;
}

function m(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, opts = {}) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = opts.cast !== false;
  mesh.receiveShadow = opts.receive === true;
  if (opts.scale) mesh.scale.set(opts.scale[0], opts.scale[1], opts.scale[2]);
  return mesh;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, s = 8) => new THREE.CylinderGeometry(rt, rb, h, s);
const cone = (r, h, s = 6) => new THREE.ConeGeometry(r, h, s);
const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
const octa = (r) => new THREE.OctahedronGeometry(r, 0);
const sph = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h);
const tor = (r, t, rs = 5, ts = 14, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, rs, ts, arc);
const grp = (x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); return g; };

/* ------------------------------- Player units ------------------------------- */

function buildHarvester() {
  const g = grp();
  g.add(m(box(0.9, 0.34, 1.15), MAT.armorDark, 0, 0.46, 0));
  g.add(m(box(0.96, 0.16, 0.5), MAT.orange, 0, 0.66, -0.3));
  g.add(m(box(0.68, 0.28, 0.46), MAT.armor, 0, 0.78, -0.25));
  g.add(m(box(0.5, 0.24, 0.34), MAT.armorDark, 0, 0.52, 0.5));
  g.add(m(box(0.42, 0.16, 0.08), MAT.cyan, 0, 0.58, 0.68, 0, 0, 0, { cast: false }));
  for (const [sx, sz] of [[-0.56, -0.38], [0.56, -0.38], [-0.56, 0.38], [0.56, 0.38]]) {
    g.add(m(cyl(0.2, 0.2, 0.2, 6), MAT.steel, sx, 0.32, sz, 0, 0, Math.PI / 2));
    g.add(m(cyl(0.11, 0.11, 0.22, 6), MAT.armorDeep, sx, 0.32, sz, 0, 0, Math.PI / 2));
  }
  const armL = m(box(0.09, 0.09, 0.62), MAT.steel, -0.34, 0.44, 0.74, 0.45, 0, 0);
  const armR = m(box(0.09, 0.09, 0.62), MAT.steel, 0.34, 0.44, 0.74, 0.45, 0, 0);
  g.add(armL, armR);
  g.add(m(box(0.26, 0.07, 0.14), MAT.orange, -0.34, 0.28, 0.98));
  g.add(m(box(0.26, 0.07, 0.14), MAT.orange, 0.34, 0.28, 0.98));
  const cargo = grp(0, 0.96, -0.25);
  cargo.add(m(octa(0.26), MAT.crystal, 0, 0.1, 0, 0, 0, 0.15, { scale: [0.75, 1.25, 0.75] }));
  cargo.visible = false;
  g.add(cargo);
  g.add(m(cyl(0.025, 0.025, 0.4, 4), MAT.steel, 0.25, 1.12, -0.25));
  const beacon = glow(0xff9a4d, 0.9, 0.5); beacon.position.set(0.25, 1.36, -0.25); g.add(beacon);
  g.userData = { cargo, beacon, height: 1.35 };
  return g;
}

function buildTrooper() {
  const g = grp();
  g.add(m(box(0.22, 0.42, 0.26), MAT.armorDark, -0.16, 0.32, 0));
  g.add(m(box(0.22, 0.42, 0.26), MAT.armorDark, 0.16, 0.32, 0));
  g.add(m(box(0.28, 0.14, 0.36), MAT.armorDeep, -0.16, 0.08, 0.04));
  g.add(m(box(0.28, 0.14, 0.36), MAT.armorDeep, 0.16, 0.08, 0.04));
  const torso = m(box(0.58, 0.52, 0.4), MAT.armor, 0, 0.8, 0);
  g.add(torso);
  g.add(m(box(0.66, 0.2, 0.3), MAT.orange, 0, 1.02, 0));
  g.add(m(box(0.3, 0.16, 0.28), MAT.armor, -0.4, 0.96, 0, 0, 0, 0.2));
  g.add(m(box(0.3, 0.16, 0.28), MAT.armor, 0.4, 0.96, 0, 0, 0, -0.2));
  g.add(m(box(0.34, 0.34, 0.34), MAT.armor, 0, 1.32, 0.02));
  g.add(m(box(0.26, 0.11, 0.06), MAT.cyan, 0, 1.34, 0.2, 0, 0, 0, { cast: false }));
  g.add(m(box(0.14, 0.15, 0.86), MAT.armorDeep, 0.34, 0.86, 0.42));
  g.add(m(box(0.07, 0.08, 0.5), MAT.steel, 0.34, 0.94, 0.42));
  g.add(m(box(0.1, 0.1, 0.12), MAT.orange, 0.34, 0.86, 0.88));
  g.add(m(cyl(0.022, 0.022, 0.42, 4), MAT.steel, -0.24, 1.3, -0.18));
  const beacon = glow(0x5fe8ff, 0.5, 0.45); beacon.position.set(-0.24, 1.54, -0.18); g.add(beacon);
  g.userData = { beacon, height: 1.55 };
  return g;
}

function buildJuggernaut() {
  const g = grp();
  for (const sx of [-0.28, 0.28]) {
    g.add(m(box(0.32, 0.56, 0.38), MAT.armorDark, sx, 0.38, 0));
    g.add(m(box(0.38, 0.18, 0.54), MAT.armorDeep, sx, 0.1, 0.05));
  }
  g.add(m(box(0.92, 0.72, 0.62), MAT.armor, 0, 1.02, 0));
  g.add(m(box(0.7, 0.28, 0.52), MAT.orange, 0, 1.36, 0.02));
  g.add(m(box(0.42, 0.24, 0.3), MAT.armor, 0, 1.62, 0.06));
  g.add(m(box(0.3, 0.11, 0.07), MAT.cyan, 0, 1.64, 0.22, 0, 0, 0, { cast: false }));
  for (const sx of [-0.66, 0.66]) {
    const pad = grp(sx, 1.26, 0);
    pad.add(m(box(0.42, 0.44, 0.56), MAT.armor, 0, 0, 0));
    pad.add(m(box(0.46, 0.14, 0.46), MAT.orange, 0, 0.2, 0));
    pad.add(m(cyl(0.13, 0.13, 0.72, 6), MAT.steel, 0, -0.14, 0.42, Math.PI / 2));
    pad.add(m(cyl(0.09, 0.05, 0.22, 6), MAT.cyanSoft, 0, -0.14, 0.86, Math.PI / 2, 0, 0, { cast: false }));
    g.add(pad);
  }
  g.add(m(box(0.5, 0.36, 0.16), MAT.armorDark, 0, 1.05, -0.38));
  for (const sx of [-0.18, 0.18]) g.add(m(cyl(0.06, 0.06, 0.3, 5), MAT.steel, sx, 1.04, -0.52));
  const beacon = glow(0x5fe8ff, 0.55, 0.4); beacon.position.set(0, 1.96, 0); g.add(beacon);
  g.userData = { beacon, height: 2.0 };
  return g;
}

function buildWarden() {
  const g = grp();
  for (const sx of [-0.76, 0.76]) {
    g.add(m(box(0.36, 0.48, 1.86), MAT.armorDeep, sx, 0.38, 0));
    g.add(m(box(0.26, 0.3, 1.9), MAT.steel, sx, 0.48, 0));
    for (const z of [-0.58, 0, 0.58]) g.add(m(cyl(0.2, 0.2, 0.4, 7), MAT.armorDark, sx, 0.2, z, 0, 0, Math.PI / 2));
  }
  g.add(m(box(1.34, 0.44, 1.72), MAT.armor, 0, 0.7, 0));
  g.add(m(box(1.44, 0.16, 0.5), MAT.orange, 0, 0.95, 0.44));
  g.add(m(box(0.9, 0.18, 0.62), MAT.armorDark, 0, 0.92, -0.58));
  const turret = grp(0, 1.02, -0.05);
  turret.add(m(cyl(0.62, 0.78, 0.36, 8), MAT.armorDark, 0, 0.16, 0));
  turret.add(m(box(0.96, 0.34, 0.94), MAT.armor, 0, 0.44, 0));
  turret.add(m(box(0.3, 0.2, 0.66), MAT.orange, -0.36, 0.6, 0.05));
  turret.add(m(box(0.3, 0.2, 0.66), MAT.orange, 0.36, 0.6, 0.05));
  turret.add(m(cyl(0.13, 0.17, 1.55, 7), MAT.steel, 0, 0.5, 1.05, Math.PI / 2));
  turret.add(m(cyl(0.18, 0.18, 0.34, 7), MAT.armorDeep, 0, 0.5, 1.72, Math.PI / 2));
  turret.add(m(box(0.26, 0.12, 0.08), MAT.cyan, 0, 0.62, 0.46, 0, 0, 0, { cast: false }));
  turret.add(m(cyl(0.025, 0.025, 0.5, 4), MAT.steel, 0.35, 0.84, -0.3));
  const beacon = glow(0x5fe8ff, 0.55, 0.5); beacon.position.set(0.35, 1.12, -0.3); turret.add(beacon);
  g.add(turret);
  g.userData = { turret, beacon, height: 1.9 };
  return g;
}

/* -------------------------------- Hive units -------------------------------- */

function buildCrawler() {
  const g = grp();
  const body = grp(0, 0.5, 0);
  body.add(m(sph(0.42, 7, 5), MAT.carapace, 0, 0.05, -0.12, 0, 0, 0, { scale: [1, 0.7, 1.35] }));
  body.add(m(sph(0.3, 7, 5), MAT.carapaceLight, 0, 0.12, 0.32, 0, 0, 0, { scale: [1, 0.72, 1.1] }));
  body.add(m(cone(0.19, 0.5, 5), MAT.carapace, 0, 0.18, 0.66, Math.PI / 2.2));
  for (const s of [-1, 1]) {
    body.add(m(cone(0.07, 0.46, 4), MAT.fleshBright, s * 0.2, 0.06, 0.84, Math.PI / 2, 0, s * 0.55));
    body.add(m(sph(0.055, 5, 4), MAT.magenta, s * 0.16, 0.27, 0.5, 0, 0, 0, { cast: false }));
    body.add(m(cone(0.09, 0.44, 4), MAT.carapaceLight, s * 0.22, 0.34, -0.28, -0.6, 0, s * 0.3));
  }
  g.add(body);
  const legs = [];
  for (const [sx, sz] of [[-1, 0.26], [1, 0.26], [-1, -0.32], [1, -0.32]]) {
    const leg = grp(sx * 0.28, 0.44, sz);
    leg.add(m(box(0.5, 0.09, 0.1), MAT.carapace, sx * 0.24, 0.05, 0, 0, 0, sx * -0.4));
    leg.add(m(box(0.1, 0.42, 0.1), MAT.carapaceLight, sx * 0.48, -0.15, 0, 0, 0, sx * 0.25));
    leg.add(m(cone(0.07, 0.22, 4), MAT.carapace, sx * 0.56, -0.42, 0, Math.PI, 0, 0));
    g.add(leg); legs.push(leg);
  }
  g.userData = { body, legs, height: 0.95 };
  return g;
}

function buildSpitter() {
  const g = grp();
  const body = grp();
  for (let i = 0; i < 4; i++) {
    const r = 0.4 - i * 0.07;
    body.add(m(sph(r, 7, 5), i % 2 ? MAT.flesh : MAT.carapaceLight, 0, r * 0.8, -0.62 + i * 0.32, 0, 0, 0, { scale: [0.95, 0.85, 1.25] }));
  }
  body.add(m(sph(0.32, 7, 5), MAT.carapaceLight, 0, 0.98, 0.4, 0, 0, 0, { scale: [0.9, 1.2, 0.95] }));
  body.add(m(cone(0.2, 0.62, 5), MAT.carapace, 0, 1.42, 0.4, 0.2, 0, 0));
  body.add(m(box(0.5, 0.12, 0.55), MAT.flesh, 0, 1.14, 0.1, 0.3, 0, 0));
  const sac = m(sph(0.34, 7, 5), MAT.acid, 0, 1.24, -0.14, 0, 0, 0, { cast: false, scale: [0.9, 0.85, 1.15] });
  body.add(sac);
  for (const s of [-1, 1]) {
    body.add(m(sph(0.055, 5, 4), MAT.magenta, s * 0.18, 1.14, 0.62, 0, 0, 0, { cast: false }));
    body.add(m(cone(0.075, 0.42, 4), MAT.fleshBright, s * 0.3, 1.1, 0.44, 1.1, 0, s * -0.6));
    body.add(m(box(0.42, 0.34, 0.14), MAT.carapaceLight, s * 0.43, 0.58, -0.14, 0, 0, s * 0.35));
  }
  for (let i = 0; i < 3; i++) body.add(m(cone(0.09, 0.36, 4), MAT.fleshBright, 0, 1.48 - i * 0.26, -0.25 - i * 0.2, -0.5, 0, 0));
  g.add(body);
  g.userData = { body, sac, height: 1.65 };
  return g;
}

function buildBehemoth() {
  const g = grp();
  const body = grp(0, 1.1, 0);
  body.add(m(sph(1.0, 8, 6), MAT.carapace, 0, 0.15, -0.15, 0, 0, 0, { scale: [1.1, 0.95, 1.35] }));
  body.add(m(sph(0.66, 8, 6), MAT.carapaceLight, 0, 0.65, -0.35, 0, 0, 0, { scale: [1.05, 0.85, 1.1] }));
  body.add(m(sph(0.46, 7, 5), MAT.flesh, 0, 0.4, 0.72, 0, 0, 0, { scale: [1, 0.85, 0.95] }));
  for (let i = 0; i < 4; i++) {
    body.add(m(cone(0.17, 0.72, 5), i % 2 ? MAT.magenta : MAT.fleshBright, 0, 1.05 + (i % 2) * 0.14, -0.75 + i * 0.36, -0.45, 0, 0));
    body.add(m(box(0.36, 0.62, 0.54), MAT.carapaceLight, (i % 2 ? 1 : -1) * (0.55 - i * 0.1), 0.32, -0.5 + i * 0.3, 0, 0, (i % 2 ? -1 : 1) * 0.28));
  }
  const core = m(sph(0.3, 7, 5), MAT.magenta, 0, 0.72, 0.2, 0, 0, 0, { cast: false, scale: [0.9, 0.8, 1] });
  body.add(core);
  for (const s of [-1, 1]) body.add(m(sph(0.08, 5, 4), MAT.magenta, s * 0.2, 0.56, 1.04, 0, 0, 0, { cast: false }));
  g.add(body);
  const arms = [];
  for (const s of [-1, 1]) {
    const arm = grp(s * 0.86, 1.3, 0.25);
    arm.add(m(box(0.32, 0.36, 0.82), MAT.carapaceLight, s * 0.15, 0.05, 0.36, 0.25, 0, 0));
    arm.add(m(box(0.2, 0.26, 0.95), MAT.carapace, s * 0.22, 0.12, 1.1, 0.55, 0, 0));
    arm.add(m(cone(0.13, 1.05, 5), MAT.fleshBright, s * 0.26, 0.0, 1.82, 1.15, 0, 0));
    g.add(arm); arms.push(arm);
    for (const z of [0.25, -0.42]) {
      g.add(m(box(0.38, 1.0, 0.44), MAT.carapace, s * 0.72, 0.52, z, s * -0.22, 0, 0));
      g.add(m(cone(0.22, 0.34, 5), MAT.carapaceLight, s * 0.76, 0.1, z + 0.08));
    }
  }
  g.userData = { body, arms, core, height: 2.5 };
  return g;
}

/* ------------------------------- Player buildings ------------------------------ */

function buildHQ() {
  const g = grp();
  g.add(m(cyl(2.7, 3.0, 0.38, 10), MAT.armorDark, 0, 0.2, 0));
  g.add(m(cyl(2.35, 2.55, 0.3, 10), MAT.steel, 0, 0.5, 0));
  g.add(m(tor(2.55, 0.055, 5, 28), MAT.cyan, 0, 0.45, 0, Math.PI / 2, 0, 0, { cast: false }));
  g.add(m(cyl(1.9, 2.2, 0.58, 8), MAT.armor, 0, 0.9, 0));
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    g.add(m(box(0.74, 0.64, 0.5), MAT.armorDark, Math.sin(a) * 2.05, 1.0, Math.cos(a) * 2.05, 0, a, 0));
    g.add(m(box(0.56, 0.2, 0.14), MAT.orange, Math.sin(a) * 2.3, 1.22, Math.cos(a) * 2.3, 0, a, 0));
  }
  g.add(m(cyl(1.05, 1.45, 1.4, 6), MAT.armor, 0, 1.85, 0));
  g.add(m(cyl(1.07, 1.12, 0.28, 6), MAT.armorDark, 0, 2.1, 0));
  g.add(m(box(1.7, 0.72, 1.5), MAT.armor, 0, 2.85, 0));
  g.add(m(box(1.74, 0.26, 0.9), MAT.glass, 0, 3.0, 0.42));
  g.add(m(box(1.8, 0.16, 1.6), MAT.orange, 0, 3.28, 0));
  g.add(m(box(0.56, 0.32, 0.56), MAT.armorDark, 0, 3.52, -0.2));
  const radar = grp(0, 3.75, -0.2);
  radar.add(m(cyl(0.36, 0.48, 0.22, 8), MAT.armor, 0, 0.1, 0));
  radar.add(m(cyl(0.05, 0.05, 0.5, 5), MAT.steel, 0, 0.38, 0));
  radar.add(m(cyl(0.66, 0.24, 0.24, 10), MAT.armor, 0, 0.68, 0, 0.55, 0, 0));
  radar.add(m(cyl(0.7, 0.7, 0.04, 10), MAT.cyanSoft, 0, 0.76, 0.1, 0.55, 0, 0, { cast: false }));
  g.add(radar);
  // Front ramp / entrance at +Z.
  g.add(m(box(1.5, 0.3, 1.1), MAT.armorDark, 0, 0.22, 2.72));
  g.add(m(box(1.1, 0.14, 0.2), MAT.cyan, 0, 0.42, 3.05, 0, 0, 0, { cast: false }));
  for (const [sx, sz] of [[-2.15, 2.15], [2.15, 2.15], [-2.15, -2.15], [2.15, -2.15]]) {
    g.add(m(cyl(0.09, 0.12, 0.5, 5), MAT.orange, sx, 0.66, sz));
    const gl = glow(0xffa64d, 1.2, 0.55); gl.position.set(sx, 0.98, sz); g.add(gl);
  }
  const halo = glow(0x4fe3ff, 6.5, 0.16); halo.position.set(0, 0.55, 0); g.add(halo);
  g.userData = { radar, height: 4.6 };
  return g;
}

function buildRelay() {
  const g = grp();
  g.add(m(cyl(1.15, 1.35, 0.3, 8), MAT.armorDark, 0, 0.15, 0));
  g.add(m(cyl(0.76, 0.95, 0.3, 8), MAT.armor, 0, 0.42, 0));
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    g.add(m(box(0.24, 0.9, 0.2), MAT.orange, Math.sin(a) * 0.64, 0.86, Math.cos(a) * 0.64, 0, a, 0));
  }
  g.add(m(cyl(0.22, 0.34, 1.8, 6), MAT.armor, 0, 1.55, 0));
  g.add(m(cyl(0.46, 0.3, 0.24, 6), MAT.armorDark, 0, 2.48, 0));
  g.add(m(tor(0.58, 0.07, 5, 20), MAT.cyan, 0, 2.48, 0, Math.PI / 2, 0, 0, { cast: false }));
  g.add(m(tor(0.76, 0.045, 5, 22), MAT.orange, 0, 0.62, 0, Math.PI / 2, 0, 0, { cast: false }));
  const orb = grp(0, 3.45, 0);
  orb.add(m(octa(0.42), MAT.crystal, 0, 0, 0, 0, 0, 0, { cast: false }));
  orb.add(m(tor(0.66, 0.035, 4, 18), MAT.cyan, 0, 0, 0, 1.1, 0.2, 0, { cast: false }));
  g.add(orb);
  const halo = glow(0x50e8ff, 3.0, 0.5); halo.position.set(0, 3.45, 0); g.add(halo);
  g.userData = { orb, halo, height: 4.2 };
  return g;
}

function buildFoundry() {
  const g = grp();
  g.add(m(box(2.8, 0.26, 2.5), MAT.armorDark, 0, 0.13, 0));
  g.add(m(box(2.55, 0.9, 2.25), MAT.armor, 0, 0.68, 0));
  g.add(m(box(2.66, 0.28, 1.3), MAT.armorDark, 0, 1.22, -0.28));
  g.add(m(box(1.72, 0.3, 1.5), MAT.orange, 0, 1.39, 0.12));
  g.add(m(box(0.8, 0.56, 1.2), MAT.armor, -0.72, 1.62, -0.22));
  g.add(m(cyl(0.18, 0.26, 0.92, 6), MAT.steel, 0.78, 1.7, -0.55));
  g.add(m(cyl(0.24, 0.2, 0.16, 6), MAT.armorDark, 0.78, 2.2, -0.55));
  g.add(m(box(1.25, 0.86, 0.14), MAT.armorDeep, 0, 0.7, 1.16));
  for (let i = 0; i < 3; i++) g.add(m(box(1.05, 0.09, 0.06), MAT.orange, 0, 0.44 + i * 0.24, 1.24, 0, 0, 0, { cast: false }));
  for (const sx of [-1.08, 1.08]) {
    g.add(m(box(0.2, 0.22, 0.14), MAT.cyan, sx, 0.86, 1.15, 0, 0, 0, { cast: false }));
  }
  g.add(m(box(0.6, 0.12, 0.5), MAT.armorDeep, -0.62, 1.6, 0.55));
  g.add(m(box(0.42, 0.1, 0.36), MAT.glass, -0.62, 1.68, 0.55, 0, 0, 0, { cast: false }));
  const halo = glow(0x4fe3ff, 3.2, 0.15); halo.position.set(0, 1.2, 0); g.add(halo);
  g.userData = { height: 2.7 };
  return g;
}

function buildFactory() {
  const g = grp();
  g.add(m(box(3.4, 0.3, 3.1), MAT.armorDark, 0, 0.15, 0));
  g.add(m(box(3.1, 1.25, 2.75), MAT.armor, 0, 0.9, 0));
  g.add(m(box(2.5, 0.5, 1.6), MAT.armorDark, 0, 1.72, -0.38));
  g.add(m(cyl(1.1, 1.1, 1.4, 8, 1, true), MAT.armor, 0, 1.52, 0)); // roof drum
  g.add(m(box(3.2, 0.22, 0.55), MAT.orange, 0, 1.78, 1.1));
  g.add(m(box(1.9, 1.34, 0.16), MAT.armorDeep, 0, 0.86, 1.41));
  for (let i = 0; i < 4; i++) g.add(m(box(1.74, 0.14, 0.08), MAT.orange, 0, 0.42 + i * 0.28, 1.5, 0, 0, 0, { cast: false }));
  g.add(m(box(0.3, 1.4, 0.18), MAT.steel, -0.92, 0.86, 1.46));
  g.add(m(box(0.3, 1.4, 0.18), MAT.steel, 0.92, 0.86, 1.46));
  const crane = grp(1.05, 2.15, -0.55);
  crane.add(m(box(0.24, 0.24, 2.3), MAT.orange, 0, 0, 0.55));
  crane.add(m(box(0.16, 1.0, 0.16), MAT.steel, 0, -0.45, 1.55));
  crane.add(m(box(0.36, 0.16, 0.36), MAT.armorDark, 0, -0.98, 1.55));
  g.add(crane);
  g.add(m(cyl(0.2, 0.26, 1.0, 6), MAT.steel, -1.1, 2.25, -0.8));
  g.add(m(cyl(0.26, 0.22, 0.18, 6), MAT.armorDark, -1.1, 2.82, -0.8));
  for (const sx of [-1.2, 1.2]) for (let i = 0; i < 3; i++) g.add(m(box(0.3, 0.13, 0.08), MAT.cyan, sx, 0.86 + i * 0.22, 1.43, 0, 0, 0, { cast: false }));
  const halo = glow(0x4fe3ff, 3.8, 0.14); halo.position.set(0, 1.4, 0); g.add(halo);
  g.userData = { crane, height: 3.5 };
  return g;
}

function buildTurret() {
  const g = grp();
  g.add(m(cyl(0.94, 1.12, 0.34, 8), MAT.armorDark, 0, 0.17, 0));
  g.add(m(cyl(0.66, 0.82, 0.32, 8), MAT.armor, 0, 0.48, 0));
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + 0.5;
    g.add(m(box(0.26, 0.72, 0.24), MAT.steel, Math.sin(a) * 0.56, 0.95, Math.cos(a) * 0.56, 0, a, 0));
  }
  const turret = grp(0, 1.42, 0);
  turret.add(m(cyl(0.42, 0.58, 0.3, 8), MAT.armorDark, 0, 0, 0));
  turret.add(m(box(0.92, 0.5, 0.86), MAT.armor, 0, 0.26, 0));
  turret.add(m(box(0.96, 0.16, 0.35), MAT.orange, 0, 0.5, -0.11));
  turret.add(m(box(0.26, 0.16, 0.07), MAT.cyan, 0, 0.3, 0.45, 0, 0, 0, { cast: false }));
  for (const sx of [-0.28, 0.28]) {
    turret.add(m(cyl(0.085, 0.11, 1.1, 6), MAT.steel, sx, 0.25, 0.85, Math.PI / 2));
    turret.add(m(cyl(0.12, 0.12, 0.24, 6), MAT.armorDeep, sx, 0.25, 1.35, Math.PI / 2));
  }
  g.add(turret);
  g.userData = { turret, height: 2.2 };
  return g;
}

/* -------------------------------- Hive structures ------------------------------- */

function buildHive() {
  const g = grp();
  const base = m(sph(2.5, 9, 6), MAT.carapace, 0, 0.9, 0, 0, 0, 0, { scale: [1.15, 0.56, 1.1] });
  g.add(base);
  g.add(m(sph(2.1, 8, 5), MAT.flesh, 0, 1.35, 0.2, 0, 0, 0, { scale: [1.1, 0.5, 1.0] }));
  for (let i = 0; i < 7; i++) {
    const a = i * Math.PI * 2 / 7 + 0.3;
    const r = 2.05 + (i % 2) * 0.25;
    g.add(m(cone(0.5, 2.8 + (i % 3) * 0.45, 5), i % 2 ? MAT.carapaceLight : MAT.carapace, Math.sin(a) * r, 1.65, Math.cos(a) * r, 0.28 * Math.cos(a), a, -0.28 * Math.sin(a)));
    if (i % 2 === 0) {
      g.add(m(sph(0.48, 7, 5), MAT.fleshBright, Math.sin(a) * 1.82, 0.92, Math.cos(a) * 1.82, 0, 0, 0, { scale: [1, 0.85, 1] }));
      g.add(m(sph(0.22, 6, 4), MAT.magenta, Math.sin(a) * 2.14, 1.02, Math.cos(a) * 2.14, 0, 0, 0, { cast: false }));
    }
  }
  g.add(m(cyl(0.7, 1.8, 2.0, 7), MAT.flesh, 0, 2.35, 0));
  g.add(m(ico(1.08, 1), MAT.carapaceLight, 0, 3.55, 0));
  const core = m(ico(0.62, 1), MAT.magenta, 0, 3.52, 0.74, 0, 0, 0, { cast: false, scale: [1, 1.1, 0.55] });
  g.add(core);
  g.add(m(cyl(0.36, 0.75, 2.3, 6), MAT.carapace, 0.1, 5.0, -0.15, 0.12, 0, 0.1));
  g.add(m(cone(0.54, 1.5, 5), MAT.fleshBright, 0.2, 6.25, -0.28, 0.1, 0, 0.16));
  for (const [sx, sz, rz] of [[-1.9, -0.8, 0.55], [1.7, 1.2, -0.6], [-0.7, 1.85, -0.35], [1.5, -1.55, -0.5]]) {
    const t = grp(sx, 1.1, sz);
    t.add(m(cyl(0.24, 0.38, 1.9, 5), MAT.flesh, 0, 0.85, 0, 0, 0, rz));
    t.add(m(cyl(0.14, 0.24, 1.3, 5), MAT.fleshBright, -rz * 0.85, 2.05, 0, 0, 0, rz * 1.7));
    t.add(m(cone(0.14, 0.55, 5), MAT.carapaceLight, -rz * 1.6, 2.8, 0, 0, 0, rz * 2.4));
    g.add(t);
  }
  for (const [sx, sz] of [[-1.45, 1.35], [1.55, 0.1], [0.2, -1.95]]) {
    g.add(m(sph(0.52, 7, 5), MAT.flesh, sx, 0.2, sz, 0, 0, 0, { scale: [1.1, 0.55, 1.1] }));
  }
  const halo = glow(0xff4fd0, 9, 0.32); halo.position.set(0, 2.4, 0); g.add(halo);
  const glowCore = glow(0xff7fe2, 3.4, 0.65); glowCore.position.set(0, 3.52, 1.2); g.add(glowCore);
  g.userData = { core, halo, glowCore, height: 7.0 };
  return g;
}

function buildPool() {
  const g = grp();
  g.add(m(tor(1.72, 0.46, 6, 14), MAT.carapace, 0, 0.26, 0, Math.PI / 2, 0, 0, { scale: [1, 1, 0.62] }));
  g.add(m(cyl(1.55, 1.62, 0.3, 12), MAT.flesh, 0, 0.32, 0));
  g.add(m(cyl(1.28, 1.28, 0.1, 16), MAT.acid, 0, 0.5, 0, 0, 0, 0, { cast: false }));
  const sacs = [];
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + 0.4;
    const r = 1.38 + (i % 2) * 0.22;
    const sac = m(sph(0.42 + (i % 3) * 0.08, 7, 5), i % 2 ? MAT.fleshBright : MAT.carapaceLight, Math.sin(a) * r, 0.74 + (i % 2) * 0.2, Math.cos(a) * r, 0, a, 0, { scale: [1, 1.1, 1] });
    g.add(sac); sacs.push(sac);
    g.add(m(cone(0.14, 0.64, 4), MAT.carapace, Math.sin(a) * (r + 0.45), 0.42, Math.cos(a) * (r + 0.45), 0.2, a, -0.35));
  }
  const bubbles = [];
  for (let i = 0; i < 5; i++) {
    const b = m(sph(0.15 + (i % 3) * 0.05, 7, 5), MAT.acid, Math.sin(i * 1.7) * 0.85, 0.62 + (i % 3) * 0.12, Math.cos(i * 1.7) * 0.85, 0, 0, 0, { cast: false });
    g.add(b); bubbles.push(b);
  }
  const halo = glow(0x9dff4d, 5.2, 0.32); halo.position.set(0, 0.7, 0); g.add(halo);
  g.userData = { sacs, bubbles, halo, height: 2.0 };
  return g;
}

/* ---------------------------------- Resources ---------------------------------- */

function buildCrystal() {
  const g = grp();
  g.add(m(ico(1.35, 0), MAT.rockDark, 0, 0.22, 0, 0, 0.5, 0, { scale: [1.15, 0.42, 1] }));
  g.add(m(ico(0.8, 0), MAT.rock, -0.88, 0.36, 0.5, 0.3, 1, 0, { scale: [1, 0.7, 1] }));
  g.add(m(ico(0.66, 0), MAT.rock, 0.92, 0.3, -0.62, 0, 2, 0.2, { scale: [1, 0.72, 1] }));
  const shards = [];
  const specs = [
    [0, 1.2, 0, 0.46, 2.6, 0, 0.12, 0.08], [-0.62, 0.9, 0.3, 0.32, 1.9, 0.15, 0.2, 0.42],
    [0.58, 0.88, 0.18, 0.34, 2.0, -0.1, -0.25, -0.38], [0.24, 0.78, -0.58, 0.28, 1.6, 0.3, 0.1, -0.25],
    [-0.42, 0.72, -0.42, 0.26, 1.45, -0.28, 0.1, 0.45], [0.72, 0.64, 0.7, 0.22, 1.15, 0.35, -0.2, -0.55]
  ];
  specs.forEach(([x, y, z, r, h, rx, rz, ry], i) => {
    const ctx = new THREE.Group();
    ctx.position.set(x, y + h * 0.42, z);
    ctx.rotation.set(rx, ry, rz);
    ctx.add(m(octa(r), i === 0 ? MAT.crystalCore : MAT.crystal, 0, 0, 0, 0, 0, 0, { scale: [1, h / (r * 1.7), 1], cast: true }));
    g.add(ctx); shards.push(ctx);
  });
  const halo = glow(0x34dcff, 6.2, 0.42); halo.position.set(0, 1.35, 0); g.add(halo);
  g.userData = { shards, halo, height: 3.2 };
  return g;
}

function buildPlasma() {
  const g = grp();
  g.add(m(tor(1.42, 0.46, 5, 12), MAT.rockDark, 0, 0.25, 0, Math.PI / 2, 0, 0, { scale: [1, 1, 0.55] }));
  g.add(m(cyl(1.25, 1.38, 0.32, 11), MAT.rock, 0, 0.2, 0));
  g.add(m(cyl(1.03, 1.03, 0.08, 14), MAT.acid, 0, 0.39, 0, 0, 0, 0, { cast: false }));
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5 + 0.2;
    g.add(m(ico(0.48 + (i % 2) * 0.18, 0), i % 2 ? MAT.rock : MAT.rockDark, Math.sin(a) * 1.55, 0.55, Math.cos(a) * 1.55, 0, a, 0.3, { scale: [1, 1.25, 0.9] }));
  }
  const bubbles = [];
  for (let i = 0; i < 6; i++) {
    const b = m(sph(0.13 + (i % 3) * 0.06, 7, 5), MAT.acid, Math.sin(i * 2.1) * 0.75, 0.5 + (i % 4) * 0.1, Math.cos(i * 2.1) * 0.75, 0, 0, 0, { cast: false });
    g.add(b); bubbles.push(b);
  }
  const halo = glow(0x8dff4d, 6.0, 0.44); halo.position.set(0, 0.8, 0); g.add(halo);
  g.userData = { bubbles, halo, height: 2.2 };
  return g;
}

/* ------------------------------------ Props ------------------------------------ */

export function buildRock(seed = 1) {
  const g = grp();
  const rng = (n) => { const x = Math.sin(seed * 91.7 + n * 37.3) * 43758.5453; return x - Math.floor(x); };
  const count = 3 + Math.floor(rng(1) * 3);
  for (let i = 0; i < count; i++) {
    const r = 0.7 + rng(i + 2) * 1.4;
    const rock = m(ico(r, 0), i % 2 ? MAT.rock : MAT.rockDark, (rng(i + 9) - 0.5) * 2.1, r * 0.45, (rng(i + 15) - 0.5) * 2.1, rng(i + 20) * 2, rng(i + 30) * 3, rng(i + 40) * 2, { scale: [1, 0.8 + rng(i) * 1.1, 0.9] });
    g.add(rock);
  }
  return g;
}

export function buildMonolith() {
  const g = grp();
  g.add(m(cyl(2.7, 3.0, 0.38, 12), MAT.rockDark, 0, 0.19, 0));
  g.add(m(cyl(2.15, 2.35, 0.28, 12), MAT.armorDeep, 0, 0.5, 0));
  g.add(m(tor(2.35, 0.07, 5, 30), MAT.gold, 0, 0.48, 0, Math.PI / 2, 0, 0, { cast: false }));
  const ring = grp(0, 2.9, 0);
  ring.add(m(tor(2.05, 0.2, 6, 24), MAT.armorDeep, 0, 0, 0, 0, 0, 0));
  ring.add(m(tor(1.72, 0.075, 5, 24), MAT.cyan, 0, 0, 0.17, 0, 0, 0, { cast: false }));
  ring.rotation.y = 0.55;
  g.add(ring);
  const float = grp(0, 2.9, 0);
  float.add(m(octa(0.62), MAT.gold, 0, 0, 0, 0, 0, 0, { cast: false, scale: [0.8, 1.25, 0.8] }));
  g.add(float);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    g.add(m(box(0.56, 1.1, 0.62), MAT.armor, Math.sin(a) * 2.25, 1.0, Math.cos(a) * 2.25, 0, a, 0.25 * (i % 2 ? 1 : -1)));
    g.add(m(box(0.32, 0.16, 0.08), MAT.cyan, Math.sin(a) * 2.32, 1.32, Math.cos(a) * 2.32, 0, a, 0, { cast: false }));
  }
  const halo = glow(0x5fe8ff, 7, 0.25); halo.position.set(0, 2.9, 0); g.add(halo);
  g.userData = { ring, float, halo, height: 4.8 };
  return g;
}

export function buildBeacon() {
  const g = grp();
  g.add(m(cyl(0.2, 0.32, 0.5, 6), MAT.armorDark, 0, 0.25, 0));
  g.add(m(cyl(0.08, 0.13, 0.9, 6), MAT.steel, 0, 0.92, 0));
  g.add(m(box(0.22, 0.22, 0.22), MAT.orange, 0, 1.46, 0, 0, Math.PI / 4, 0));
  const gl = glow(0xffa04d, 1.6, 0.65); gl.position.set(0, 1.55, 0); g.add(gl);
  return g;
}

/* ---------------------------------- Factory ----------------------------------- */

export function buildModel(type) {
  switch (type) {
    case 'harvester': return buildHarvester();
    case 'trooper': return buildTrooper();
    case 'juggernaut': return buildJuggernaut();
    case 'warden': return buildWarden();
    case 'crawler': return buildCrawler();
    case 'spitter': return buildSpitter();
    case 'behemoth': return buildBehemoth();
    case 'hq': return buildHQ();
    case 'relay': return buildRelay();
    case 'foundry': return buildFoundry();
    case 'factory': return buildFactory();
    case 'turret': return buildTurret();
    case 'hive': return buildHive();
    case 'pool': return buildPool();
    case 'crystal': return buildCrystal();
    case 'plasma': return buildPlasma();
    default: return grp();
  }
}
