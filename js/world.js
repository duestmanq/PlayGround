// STARFALL COMMAND — 3D battlefield, sky, lighting, camera and transient FX.
import * as THREE from '../vendor/three.module.min.js';
import { buildModel, buildRock, buildBeacon, buildMonolith, glow } from './models.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// Deterministic organic undulation used for the terrain and its colouring.
function fbm(x, z) {
  return (
    Math.sin(x * 0.11 + Math.cos(z * 0.07) * 2.1) * 0.5 +
    Math.sin(z * 0.09 - Math.sin(x * 0.06) * 1.7) * 0.35 +
    Math.sin((x + z) * 0.17) * 0.15
  );
}
function terrainHeight(x, z) {
  const r = Math.hypot(x, z);
  if (r < 31.4) return 0;
  const ramp = smooth(31.4, 46, r);
  const ridge = 2.0 + fbm(x * 1.3, z * 1.3) * 2.6 + Math.sin(r * 0.28 + fbm(x, z) * 2.0) * 1.1;
  return Math.max(0, ramp * ridge);
}

/* --------------------------------- Sky assets -------------------------------- */
function makeSky() {
  const geo = new THREE.SphereGeometry(360, 32, 18);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color(0x02050d) },
      mid: { value: new THREE.Color(0x10243c) },
      horizon: { value: new THREE.Color(0x3d4a5e) },
      glowColor: { value: new THREE.Color(0xff7d4a) },
      sunDir: { value: new THREE.Vector3(0.55, 0.06, -0.83).normalize() }
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 vDir;
      uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform vec3 glowColor; uniform vec3 sunDir;
      void main() {
        float h = clamp(vDir.y, -0.1, 1.0);
        vec3 col = mix(horizon, mid, smoothstep(0.0, 0.22, h));
        col = mix(col, top, smoothstep(0.16, 0.7, h));
        float band = exp(-pow((h - 0.03) * 9.0, 2.0));
        col += glowColor * band * 0.35;
        float sun = pow(max(dot(normalize(vDir), sunDir), 0.0), 24.0);
        col += glowColor * sun * 0.55;
        col += vec3(0.18, 0.32, 0.55) * pow(max(1.0 - abs(h), 0.0), 6.0) * 0.12;
        gl_FragColor = vec4(col, 1.0);
      }`
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -20;
  mesh.frustumCulled = false;
  return mesh;
}

function makeStars() {
  const R = rng(90210);
  const count = 620;
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const theta = R() * TAU;
    const y = 0.08 + R() * 0.92;
    const s = Math.sqrt(1 - y * y);
    const rad = 318;
    pos[i * 3] = Math.cos(theta) * s * rad;
    pos[i * 3 + 1] = y * rad;
    pos[i * 3 + 2] = Math.sin(theta) * s * rad;
    const tone = R();
    c.setHSL(0.55 + tone * 0.1, 0.5, 0.65 + R() * 0.3);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size: 1.7, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, fog: false });
  const pts = new THREE.Points(geo, mat);
  pts.renderOrder = -18;
  pts.frustumCulled = false;
  return pts;
}

function makePlanet() {
  const g = new THREE.Group();
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grd = ctx.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, '#365986'); grd.addColorStop(0.35, '#5d7ba6'); grd.addColorStop(0.58, '#8b7ca8');
  grd.addColorStop(0.8, '#3f4f7d'); grd.addColorStop(1, '#1c2745');
  ctx.fillStyle = grd; ctx.fillRect(0, 0, 512, 256);
  const R = rng(4711);
  for (let i = 0; i < 34; i++) {
    const y = R() * 256;
    const h = 3 + R() * 15;
    ctx.fillStyle = `rgba(${R() > 0.5 ? '210,190,235' : '20,30,65'},${0.08 + R() * 0.16})`;
    ctx.beginPath();
    ctx.ellipse(256, y, 270, h, 0, 0, TAU);
    ctx.fill();
  }
  // Terminator shadow on the lower-left side.
  const shade = ctx.createLinearGradient(0, 0, 512, 256);
  shade.addColorStop(0, 'rgba(2,6,18,0.82)'); shade.addColorStop(0.48, 'rgba(2,6,18,0.1)'); shade.addColorStop(1, 'rgba(255,210,180,0.12)');
  ctx.fillStyle = shade; ctx.fillRect(0, 0, 512, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(34, 40, 24),
    new THREE.MeshBasicMaterial({ map: tex, fog: false, transparent: true, opacity: 0.92 })
  );
  planet.renderOrder = -12;
  g.add(planet);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(52, 0.85, 6, 96),
    new THREE.MeshBasicMaterial({ color: 0xa4c7ea, transparent: true, opacity: 0.34, fog: false })
  );
  ring.scale.set(1, 1, 0.2);
  ring.rotation.set(1.24, 0.15, 0.42);
  ring.renderOrder = -11;
  g.add(ring);
  g.position.set(82, 88, -270);
  g.rotation.z = -0.3;
  return g;
}

/* --------------------------------- Terrain ---------------------------------- */
function makeTerrain() {
  const size = 190, seg = 112;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cA = new THREE.Color(0x182531), cB = new THREE.Color(0x243b46), cC = new THREE.Color(0x352f3e), cD = new THREE.Color(0x2b3550);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const r = Math.hypot(x, z);
    pos.setY(i, terrainHeight(x, z) - 0.02);
    const n = fbm(x * 1.7, z * 1.7) * 0.5 + 0.5;
    const m = fbm(x * 0.45 + 30, z * 0.45 - 12) * 0.5 + 0.5;
    tmp.copy(cA).lerp(cB, n * 0.75);
    if (r > 22) tmp.lerp(cC, smooth(22, 46, r) * (0.35 + m * 0.35));
    if (r > 32) tmp.lerp(cD, smooth(32, 60, r) * 0.45);
    // Soft worn paths around the centre and the two bases.
    const path = Math.max(0, 1 - Math.abs(fbm(x * 0.24 + 11, z * 0.24) - 0.18) * 5.5) * smooth(8, 20, r) * (1 - smooth(31, 36, r));
    tmp.lerp(new THREE.Color(0x3a4c52), path * 0.34);
    colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0.08 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

function makeGrid() {
  const R = 30.4, positions = [];
  for (let g = -24; g <= 24; g += 8) {
    const half = Math.sqrt(Math.max(0, R * R - g * g));
    positions.push(g, 0, -half, g, 0, half);
    positions.push(-half, 0, g, half, 0, g);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({ color: 0x58c6e4, transparent: true, opacity: 0.085, depthWrite: false, blending: THREE.AdditiveBlending });
  const lines = new THREE.LineSegments(geo, mat);
  lines.position.y = 0.025;
  return lines;
}

function makePad(x, z, radius, color, opacity) {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const m = new THREE.Mesh(new THREE.RingGeometry(radius, radius + 0.09, 72), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0.035, z);
  return m;
}

function makeRocks() {
  const g = new THREE.Group();
  const R = rng(1337);
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * TAU + (R() - 0.5) * 0.16;
    const r = 31.2 + R() * 5.6;
    const x = Math.sin(a) * r, z = Math.cos(a) * r;
    const rock = buildRock(i + 1);
    rock.position.set(x, terrainHeight(x, z) - 0.15, z);
    const s = 0.85 + R() * 1.05;
    rock.scale.set(s, s * (0.85 + R() * 0.5), s);
    rock.rotation.y = R() * TAU;
    rock.traverse((c) => { if (c.isMesh) { c.castShadow = false; c.receiveShadow = true; } });
    g.add(rock);
  }
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * TAU + (R() - 0.5) * 0.3;
    const r = 42 + R() * 17;
    const x = Math.sin(a) * r, z = Math.cos(a) * r;
    const rock = buildRock(i + 80);
    rock.position.set(x, terrainHeight(x, z) - 0.5, z);
    const s = 1.9 + R() * 2.3;
    rock.scale.set(s, s * (0.9 + R() * 0.8), s);
    rock.rotation.y = R() * TAU;
    rock.traverse((c) => { if (c.isMesh) { c.castShadow = false; c.receiveShadow = false; } });
    g.add(rock);
  }
  return g;
}

/* -------------------------------- Main world -------------------------------- */
export class GameWorld {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x040810);
    this.scene.fog = new THREE.FogExp2(0x0a1424, 0.0078);

    this.camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 700);
    this.camera.position.set(-15, 28, 34);
    this.camera.lookAt(0, 0, 0);

    this.entityRoot = new THREE.Group();
    this.overlayRoot = new THREE.Group();
    this.fxRoot = new THREE.Group();
    this.scene.add(this.entityRoot, this.overlayRoot, this.fxRoot);

    this._buildSky();
    this._buildLights();
    this._buildTerrain();
    this._buildProps();
    this._buildEffects();

    this._effects = [];
    this._projMats = {};
    this._clock = 0;
  }

  _buildSky() {
    this.sky = makeSky();
    this.scene.add(this.sky);
    this.scene.add(makeStars());
    this.scene.add(makePlanet());
  }

  _buildLights() {
    const hemi = new THREE.HemisphereLight(0x8fc8ff, 0x2a2030, 1.35);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffe2c2, 2.7);
    sun.position.set(-24, 42, 26);
    sun.target.position.set(0, 0, 0);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera;
    sc.left = -40; sc.right = 40; sc.top = 40; sc.bottom = -40; sc.near = 4; sc.far = 110;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.05;
    this.scene.add(sun, sun.target);
    this.sun = sun;
    const rim = new THREE.DirectionalLight(0x4a8cff, 0.75);
    rim.position.set(26, 20, -30);
    this.scene.add(rim);
    const hive = new THREE.PointLight(0xff3fc4, 70, 34, 2);
    hive.position.set(18, 6, -14);
    this.scene.add(hive);
    this.hiveLight = hive;
    const base = new THREE.PointLight(0x39cfff, 26, 22, 2);
    base.position.set(-14, 5, 13);
    this.scene.add(base);
  }

  _buildTerrain() {
    const terrain = makeTerrain();
    this.scene.add(terrain);
    this.scene.add(makeGrid());
    this.scene.add(makePad(-15, 13.5, 6.7, 0x4fe3ff, 0.2));
    this.scene.add(makePad(-15, 13.5, 6.95, 0x4fe3ff, 0.07));
    this.scene.add(makePad(18, -14, 7.6, 0xff4fd0, 0.18));
    this.scene.add(makePad(-1.5, 4.5, 4.3, 0xffc24d, 0.22));
    this.scene.add(makePad(4.5, -1.0, 3.0, 0xb8ff4a, 0.12));
  }

  _buildProps() {
    // Ancient relay monolith at the battlefield centre.
    const mono = buildMonolith();
    mono.position.set(-1.5, 0, 4.5);
    mono.traverse((c) => { if (c.isMesh) c.receiveShadow = true; });
    this.scene.add(mono);
    this.monolith = mono;

    // Small direction beacons frame the lanes without blocking movement.
    for (const [x, z] of [[-20.4, 10.8], [-12.2, 19.8], [-5.8, 8.2], [2.6, 0.6], [9.2, 2.4], [9.4, -7.0], [25.2, 4.4], [-8.0, -8.0]]) {
      const b = buildBeacon();
      b.position.set(x, 0, z);
      b.rotation.y = x * 0.3;
      this.scene.add(b);
    }

    this.scene.add(makeRocks());

    // Drifting motes of light above the battlefield.
    const R = rng(2468);
    const N = 260;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const a = R() * TAU, r = 3 + R() * 33;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = 0.4 + R() * 12;
      pos[i * 3 + 2] = Math.sin(a) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: 0x9fe4ff, size: 0.13, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    this.dust = new THREE.Points(geo, mat);
    this.scene.add(this.dust);
  }

  _buildEffects() {
    this._ringGeo = new THREE.RingGeometry(0.78, 1.0, 48);
    this._barBgGeo = new THREE.PlaneGeometry(1, 1);
    this._projGeo = {
      bullet: new THREE.BoxGeometry(0.09, 0.09, 1.0),
      laser: new THREE.BoxGeometry(0.13, 0.13, 1.9),
      plasma: new THREE.SphereGeometry(0.21, 8, 6),
      shell: new THREE.SphereGeometry(0.24, 8, 6),
      acid: new THREE.SphereGeometry(0.19, 7, 5)
    };
    this._projColor = { bullet: 0xa6f7ff, laser: 0x7ff3ff, plasma: 0x6eeaff, shell: 0xffb054, acid: 0xa9ff4d };
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  }

  setCamera(target, yaw, dist, pitch = 0.95) {
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    this.camera.position.set(
      target.x + Math.sin(yaw) * cp * dist,
      sp * dist,
      target.z + Math.cos(yaw) * cp * dist
    );
    this.camera.lookAt(target.x, 0.4, target.z);
    this.camera.updateMatrixWorld();
  }

  /* ------------------------------- Overlay helpers ------------------------------ */
  createSelectionRing(color = 0x4fe3ff) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(this._ringGeo, mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    ring.visible = false;
    ring.renderOrder = 5;
    ring.userData.phase = Math.random() * 6;
    return ring;
  }

  createHealthBar(width = 1.3) {
    const group = new THREE.Group();
    const bgMat = new THREE.MeshBasicMaterial({ color: 0x050b13, transparent: true, opacity: 0.86, depthTest: false, depthWrite: false });
    const frameMat = new THREE.MeshBasicMaterial({ color: 0x9fc6de, transparent: true, opacity: 0.35, depthTest: false, depthWrite: false });
    const fillMat = new THREE.MeshBasicMaterial({ color: 0x6dffb0, transparent: true, opacity: 1, depthTest: false, depthWrite: false });
    const frame = new THREE.Mesh(this._barBgGeo, frameMat);
    frame.scale.set(width + 0.12, 0.21, 1); frame.renderOrder = 39;
    const bg = new THREE.Mesh(this._barBgGeo, bgMat);
    bg.scale.set(width, 0.13, 1); bg.position.z = 0.001; bg.renderOrder = 40;
    const fillGeo = this._barBgGeo.clone();
    fillGeo.translate(0.5, 0, 0);
    const fill = new THREE.Mesh(fillGeo, fillMat);
    fill.position.set(-width / 2, 0, 0.002);
    fill.scale.set(width, 0.13, 1);
    fill.renderOrder = 41;
    group.add(frame, bg, fill);
    group.visible = false;
    group.userData = { width, fill, fillMat, frameMat };
    return group;
  }

  setBarRatio(bar, ratio, color = null) {
    const w = bar.userData.width;
    const r = clamp(ratio, 0, 1);
    bar.userData.fill.scale.x = Math.max(0.0001, w * r);
    if (color !== null) bar.userData.fillMat.color.setHex(color);
  }

  createProjectileMesh(kind) {
    const geo = this._projGeo[kind] || this._projGeo.bullet;
    const mat = new THREE.MeshBasicMaterial({ color: this._projColor[kind] || 0xffffff, toneMapped: false, fog: false });
    const mesh = new THREE.Mesh(geo, mat);
    if (kind === 'shell' || kind === 'plasma' || kind === 'acid') {
      const s = glow(this._projColor[kind], kind === 'shell' ? 1.5 : 1.15, 0.8);
      s.userData.fx = true;
      mesh.add(s);
    }
    mesh.frustumCulled = false;
    return mesh;
  }

  createRallyMarker() {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0x4fe3ff, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.64, 28), mat);
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.07;
    const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.25, 0), new THREE.MeshBasicMaterial({ color: 0x8ff3ff, toneMapped: false, transparent: true, opacity: 0.95 }));
    diamond.scale.set(0.8, 1.5, 0.8); diamond.position.y = 1.15;
    const gl = glow(0x4fe3ff, 1.8, 0.55); gl.position.y = 1.15;
    g.add(ring, diamond, gl);
    g.visible = false;
    g.userData.diamond = diamond;
    return g;
  }

  /* --------------------------------- FX spawns --------------------------------- */
  spawnExplosion(x, y, z, color = 0xffa24d, scale = 1) {
    const count = Math.round(14 + 10 * Math.min(1.6, scale));
    const pos = new Float32Array(count * 3);
    const vel = [];
    const R = rng((Math.random() * 1e9) | 0);
    for (let i = 0; i < count; i++) {
      const a = R() * TAU, el = R() * Math.PI * 0.55, sp = (1.8 + R() * 5.2) * scale;
      pos[i * 3] = (R() - 0.5) * 0.4 * scale;
      pos[i * 3 + 1] = (R() - 0.5) * 0.4 * scale + 0.4 * scale;
      pos[i * 3 + 2] = (R() - 0.5) * 0.4 * scale;
      vel.push([Math.cos(a) * Math.cos(el) * sp, Math.sin(el) * sp + 1.4 * scale, Math.sin(a) * Math.cos(el) * sp]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color, size: 0.34 * Math.min(1.8, scale), transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    const pts = new THREE.Points(geo, mat);
    pts.position.set(x, y, z);
    pts.frustumCulled = false;
    this.fxRoot.add(pts);

    const flash = glow(color, 4.2 * scale, 0.95);
    flash.position.set(x, y, z);
    this.fxRoot.add(flash);

    // Hot core flash.
    const core = glow(0xfff2d0, 1.6 * scale, 0.9);
    core.position.set(x, y + 0.2, z);
    this.fxRoot.add(core);

    const life = 0.62 + scale * 0.15;
    this._effects.push({
      age: 0, life,
      update: (dt, k) => {
        const p = geo.attributes.position.array;
        for (let i = 0; i < count; i++) {
          p[i * 3] += vel[i][0] * dt;
          p[i * 3 + 1] += vel[i][1] * dt;
          p[i * 3 + 2] += vel[i][2] * dt;
          vel[i][1] -= 9.5 * dt;
        }
        geo.attributes.position.needsUpdate = true;
        mat.opacity = Math.pow(1 - k, 1.4);
        const fs = (0.4 + k * 0.75) * scale;
        flash.scale.set(4.2 * scale * fs, 4.2 * scale * fs, 1);
        flash.material.opacity = 0.9 * Math.pow(1 - k, 2);
        const cs = (1 - k) * 1.4 * scale;
        core.scale.set(cs, cs, 1);
        core.material.opacity = Math.pow(1 - k, 3);
      },
      dispose: () => {
        this.fxRoot.remove(pts, flash, core);
        geo.dispose(); mat.dispose(); flash.material.map?.dispose(); flash.material.dispose(); core.material.map?.dispose(); core.material.dispose();
      }
    });
  }

  spawnHit(x, y, z, color = 0xffe0a8, size = 1) {
    const s = glow(color, 0.9 * size, 0.9);
    s.position.set(x, y, z);
    this.fxRoot.add(s);
    this._effects.push({
      age: 0, life: 0.2,
      update: (dt, k) => {
        const sc = 0.9 * size * (1 + k * 0.9);
        s.scale.set(sc, sc, 1);
        s.material.opacity = 0.9 * (1 - k);
      },
      dispose: () => { this.fxRoot.remove(s); s.material.map?.dispose(); s.material.dispose(); }
    });
  }

  spawnPing(x, z, color = 0x4fe3ff, maxScale = 2.3) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 36), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.07, z);
    this.fxRoot.add(ring);
    this._effects.push({
      age: 0, life: 0.5,
      update: (dt, k) => {
        const e = 1 - Math.pow(1 - k, 3);
        const s = 0.6 + e * maxScale;
        ring.scale.set(s, s, s);
        mat.opacity = 0.9 * (1 - k);
      },
      dispose: () => { this.fxRoot.remove(ring); ring.geometry.dispose(); mat.dispose(); }
    });
  }

  floatText() { /* reserved */ }

  /* ---------------------------------- Frame ----------------------------------- */
  update(dt) {
    this._clock += dt;
    const t = this._clock;
    if (this.monolith) {
      const u = this.monolith.userData;
      if (u.ring) { u.ring.rotation.y = 0.55 + t * 0.22; u.ring.rotation.x = Math.sin(t * 0.35) * 0.1; }
      if (u.float) { u.float.rotation.y = t * 0.7; u.float.position.y = 2.9 + Math.sin(t * 1.1) * 0.24; }
      if (u.halo) u.halo.material.opacity = 0.2 + Math.sin(t * 1.3) * 0.06;
    }
    if (this.dust) { this.dust.rotation.y = t * 0.012; this.dust.position.y = Math.sin(t * 0.3) * 0.25; }
    if (this.hiveLight) this.hiveLight.intensity = 62 + Math.sin(t * 2.1) * 12;
    for (let i = this._effects.length - 1; i >= 0; i--) {
      const fx = this._effects[i];
      fx.age += dt;
      const k = Math.min(1, fx.age / fx.life);
      fx.update(dt, k);
      if (k >= 1) { fx.dispose(); this._effects.splice(i, 1); }
    }
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  clearTransient() {
    for (const fx of this._effects) fx.dispose();
    this._effects.length = 0;
    while (this.fxRoot.children.length) {
      const child = this.fxRoot.children[0];
      this.fxRoot.remove(child);
      child.traverse((o) => {
        if (o.isSprite) { o.material?.map?.dispose(); o.material?.dispose(); }
        else if (o.isMesh || o.isLine || o.isPoints) { o.geometry?.dispose(); o.material?.dispose(); }
      });
    }
  }
}
