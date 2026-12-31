// STARFALL COMMAND — game rules, interface, input and main loop.
import * as THREE from '../vendor/three.module.min.js';
import {
  MAP, MAP_RADIUS, WORLD_LIMIT, START_CRYSTAL, START_PLASMA,
  UNIT_TYPES, BUILDING_TYPES, RESOURCE_TYPES, DIFFICULTY, COMMAND_DEFS, ICONS
} from './data.js';
import { GameWorld } from './world.js';
import { buildModel } from './models.js';
import { audio } from './audio.js';

/* ------------------------------------ DOM ----------------------------------- */
const $ = (id) => document.getElementById(id);
const dom = {
  canvas: $('game-canvas'), hud: $('hud'),
  resCrystal: $('resCrystal'), resPlasma: $('resPlasma'),
  supplyUsed: $('supplyUsed'), supplyCap: $('supplyCap'), supplyBox: $('supplyBox'),
  gameClock: $('gameClock'), objCount: $('objCount'), waveInfo: $('waveInfo'),
  pip1: $('pip1'), pip2: $('pip2'), pip3: $('pip3'),
  alerts: $('alerts'), modeHint: $('mode-hint'), selectionBox: $('selection-box'),
  minimap: $('minimap'), selTag: $('selTag'), selectionBody: $('selectionBody'),
  cmdTag: $('cmdTag'), commandCard: $('commandCard'), tooltip: $('tooltip'),
  startScreen: $('start-screen'), pauseScreen: $('pause-screen'),
  helpScreen: $('help-screen'), endScreen: $('end-screen'), endTitle: $('endTitle'),
  endKicker: $('endKicker'), endCopy: $('endCopy'), endStats: $('endStats'),
  startBtn: $('startBtn'), pauseBtn: $('pauseBtn'), soundBtn: $('soundBtn'), helpBtn: $('helpBtn'),
  resumeBtn: $('resumeBtn'), restartBtn: $('restartBtn'), menuBtn: $('menuBtn'),
  helpCloseBtn: $('helpCloseBtn'), playAgainBtn: $('playAgainBtn'), endMenuBtn: $('endMenuBtn')
};
document.querySelectorAll('[data-icon]').forEach((el) => { el.innerHTML = ICONS[el.dataset.icon] || ''; });

const world = new GameWorld(dom.canvas);
const miniCtx = dom.minimap.getContext('2d');

/* --------------------------------- Constants -------------------------------- */
const PLAYER = 'player', ENEMY = 'enemy', NEUTRAL = 'neutral';
const MINE_TIME = { crystal: 2.0, plasma: 1.7 };
const HARVEST_YIELD = { crystal: 8, plasma: 4 };
const CRYSTAL_RESERVE = 1500;
const CAM_LIMIT = 32;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);

/* ---------------------------------- State ----------------------------------- */
const state = {
  phase: 'menu', diffKey: 'normal', diff: DIFFICULTY.normal,
  time: 0, animTime: 0, wave: 0, waveTimer: 34, waveWarned: false, poolTimers: [26, 30],
  entities: [], byId: new Map(), nextId: 1, selected: [],
  groups: { 1: [], 2: [], 3: [], 4: [], 5: [] },
  mode: null, placing: null, ghost: null, projectiles: [],
  resources: { crystal: START_CRYSTAL, plasma: START_PLASMA },
  stats: { kills: 0, trained: 0, built: 0, gathered: 0, unitsLost: 0, buildingsLost: 0 },
  objectives: { hiveId: 0, poolIds: [] }, rallyMarker: null, menuT: 0
};
const ui = { text: new Map(), selKey: null, cmdSig: null, miniAcc: 0, lastClick: { id: 0, t: 0 } };
const keys = new Set();

const cam = { x: -10, z: 9, yaw: -0.3, dist: 36, pitch: 0.95, tx: -10, tz: 9, tyaw: -0.3, tdist: 36 };
function setCam(x, z, yaw, dist, snap = true) {
  cam.tx = x; cam.tz = z; cam.tyaw = yaw; cam.tdist = dist;
  if (snap) { cam.x = x; cam.z = z; cam.yaw = yaw; cam.dist = dist; }
}
function clampCamTarget() {
  const r = Math.hypot(cam.tx, cam.tz);
  if (r > CAM_LIMIT) { cam.tx *= CAM_LIMIT / r; cam.tz *= CAM_LIMIT / r; }
}
function focusCamera(x, z) { cam.tx = x; cam.tz = z; clampCamTarget(); }
function clampWorld(x, z, margin = 0.7) {
  const lim = WORLD_LIMIT - margin, r = Math.hypot(x, z);
  return r > lim ? { x: x * lim / r, z: z * lim / r } : { x, z };
}
function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
function hideTip() { dom.tooltip.hidden = true; }
function invalidateUI() { ui.selKey = null; ui.cmdSig = null; hideTip(); }

/* ----------------------------- Entity lifecycle ----------------------------- */
function disposeModel(root) {
  root.traverse((o) => {
    if (o.isMesh) o.geometry?.dispose();
    else if (o.isSprite) { o.material?.map?.dispose(); o.material?.dispose(); }
  });
}
function removeVisual(e) {
  if (e.mesh) { world.entityRoot.remove(e.mesh); disposeModel(e.mesh); e.mesh = null; }
  if (e.bar) {
    world.overlayRoot.remove(e.bar);
    e.bar.userData.fill.geometry.dispose();
    e.bar.userData.fillMat.dispose(); e.bar.userData.frameMat.dispose();
    e.bar.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    e.bar = null;
  }
  if (e.ring) { world.overlayRoot.remove(e.ring); e.ring.material.dispose(); e.ring = null; }
}
function registerEntity(e) {
  e.mesh.userData.entityId = e.id;
  e.mesh.traverse((o) => { o.userData.entityId = e.id; });
  world.entityRoot.add(e.mesh);
  if (e.bar) world.overlayRoot.add(e.bar);
  if (e.ring) world.overlayRoot.add(e.ring);
  state.entities.push(e);
  state.byId.set(e.id, e);
  return e;
}

function addUnit(type, team, x, z, opts = {}) {
  const def = UNIT_TYPES[type];
  const id = state.nextId++;
  const mesh = buildModel(type);
  const p = clampWorld(x, z, def.radius + 0.15);
  const heading = opts.heading ?? 0;
  mesh.position.set(p.x, 0, p.z);
  mesh.rotation.y = heading;
  const maxHp = Math.max(1, Math.round(def.hp * (team === ENEMY ? state.diff.enemyHp : 1)));
  const bar = world.createHealthBar(def.barWidth);
  const ring = world.createSelectionRing(team === ENEMY ? 0xff4fa3 : 0x4fe3ff);
  const scale = team === ENEMY ? state.diff.enemyDamage : 1;
  const e = {
    id, kind: 'unit', type, def, team, x: p.x, z: p.z, radius: def.radius, heading,
    mesh, bar, ring, alive: true, hp: maxHp, maxHp, attackScale: scale,
    cd: opts.cd ?? Math.random() * 0.25, order: opts.order ? { ...opts.order } : { type: 'idle' },
    carry: 0, carryType: null, moving: false, selected: false, spawnTime: state.time,
    barY: (mesh.userData.height || def.height) + 0.55, harvestBob: 0
  };
  if (e.order.type === 'harvest') { e.order.node = null; e.order.timer = 0; e.order.pendingNode = null; }
  if (type === 'harvester') { const c = mesh.userData.cargo; if (c) c.visible = false; }
  ring.scale.setScalar(def.radius * 1.45);
  registerEntity(e);
  return e;
}

function addBuilding(type, team, x, z, opts = {}) {
  const def = BUILDING_TYPES[type];
  const id = state.nextId++;
  const mesh = buildModel(type);
  const p = clampWorld(x, z, 0.2);
  const heading = opts.rotation ?? 0;
  mesh.position.set(p.x, 0, p.z);
  mesh.rotation.y = heading;
  mesh.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
  const instant = opts.instant !== false || !def.buildTime;
  const maxHp = Math.max(1, Math.round(def.hp * (team === ENEMY ? state.diff.enemyHp : 1)));
  const bar = world.createHealthBar(def.barWidth || 3);
  const ring = world.createSelectionRing(team === ENEMY ? 0xff4fa3 : 0x4fe3ff);
  const e = {
    id, kind: 'building', type, def, team, x: p.x, z: p.z, radius: def.radius, heading,
    mesh, bar, ring, alive: true, hp: instant ? maxHp : Math.max(1, Math.round(maxHp * 0.12)), maxHp,
    constructing: !instant, buildProgress: instant ? 1 : 0, queue: [], prodTime: 0, spawnCount: 0,
    rally: null, cd: Math.random() * 0.3, turretAngle: 0, selected: false, attackScale: 1,
    barY: (mesh.userData.height || def.height) + 0.55
  };
  if (type === 'hive' || type === 'pool') e.attackScale = state.diff.enemyDamage;
  if (!instant) mesh.scale.y = 0.16;
  ring.scale.setScalar(def.radius + 0.35);
  if (mesh.userData.bubbles) mesh.userData.bubbles.forEach((b) => { b.userData.baseY = b.position.y; });
  if (mesh.userData.sacs) mesh.userData.sacs.forEach((s) => { s.userData.baseY = s.position.y; });
  registerEntity(e);
  return e;
}

function addResource(type, x, z, opts = {}) {
  const def = RESOURCE_TYPES[type];
  const id = state.nextId++;
  const mesh = buildModel(type);
  mesh.position.set(x, 0, z);
  mesh.rotation.y = opts.rotation ?? 0;
  mesh.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
  const ring = world.createSelectionRing(type === 'crystal' ? 0xffd166 : 0xb6ff55);
  ring.scale.setScalar(def.radius * 1.14);
  const e = {
    id, kind: 'resource', type, def, team: NEUTRAL, x, z, radius: def.radius,
    mesh, bar: null, ring, alive: true, hp: 0, maxHp: 0, selected: false,
    amount: type === 'crystal' ? (opts.amount ?? CRYSTAL_RESERVE) : Infinity, maxAmount: opts.amount ?? CRYSTAL_RESERVE
  };
  registerEntity(e);
  return e;
}

/* ------------------------------- Query helpers ------------------------------ */
const alive = (e) => !!(e && e.alive);
function playerUnits() { return state.entities.filter((e) => e.alive && e.kind === 'unit' && e.team === PLAYER); }
function selectedUnits() { return state.selected.filter((e) => e.alive && e.kind === 'unit' && e.team === PLAYER); }
function nearestHQ() { return state.entities.find((e) => e.alive && e.kind === 'building' && e.type === 'hq' && e.team === PLAYER); }
function nearestResource(x, z, type = null) {
  let best = null, bd = Infinity, fallback = null, fd = Infinity;
  for (const e of state.entities) {
    if (!e.alive || e.kind !== 'resource') continue;
    const d = dist2(x, z, e.x, e.z);
    if (d < fd) { fd = d; fallback = e; }
    if (type && e.type !== type) continue;
    if (d < bd) { bd = d; best = e; }
  }
  return best || fallback;
}
function hasCompleted(type) {
  return state.entities.some((e) => e.alive && e.kind === 'building' && e.team === PLAYER && e.type === type && !e.constructing);
}
function calcSupplyCap() {
  let cap = 0;
  for (const e of state.entities) if (e.alive && e.kind === 'building' && e.team === PLAYER && !e.constructing && e.def.supply) cap += e.def.supply;
  return cap;
}
function calcSupplyUsed() {
  let used = 0;
  for (const e of state.entities) {
    if (!e.alive) continue;
    if (e.kind === 'unit' && e.team === PLAYER) used += e.def.supply;
    else if (e.kind === 'building' && e.team === PLAYER && !e.constructing) {
      for (const t of e.queue) used += UNIT_TYPES[t].supply;
    }
  }
  return used;
}
function canAfford(cost) { return state.resources.crystal >= (cost.crystal || 0) && state.resources.plasma >= (cost.plasma || 0); }
function missingCost(cost) {
  const noC = state.resources.crystal < (cost.crystal || 0);
  const noP = state.resources.plasma < (cost.plasma || 0);
  if (noC && noP) return 'resources';
  return noC ? 'crystal' : 'plasma';
}
function canProduce(b) {
  return b && b.kind === 'building' && b.team === PLAYER && (b.type === 'hq' || (b.def.produces && b.def.produces.length));
}
function targetCenterY(t) {
  if (t.kind === 'building') return Math.min(2.4, (t.mesh.userData.height || t.def.height || 2) * 0.45);
  return Math.min(2.0, (t.def.height || 1.2) * 0.58);
}
function face(unit, tx, tz, dt, rate = 12) {
  const target = Math.atan2(tx - unit.x, tz - unit.z);
  let d = target - unit.heading;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  unit.heading += d * Math.min(1, rate * dt);
  unit.mesh.rotation.y = unit.heading;
}

/* ------------------------------- Match setup -------------------------------- */
function clearMatch() {
  for (const e of state.entities) removeVisual(e);
  world.entityRoot.clear();
  world.overlayRoot.clear();
  world.clearTransient();
  state.entities = []; state.byId.clear(); state.nextId = 1;
  state.selected = []; state.groups = { 1: [], 2: [], 3: [], 4: [], 5: [] };
  state.projectiles = []; state.mode = null; state.placing = null; state.ghost = null;
  state.rallyMarker = null;
  dom.selectionBox.hidden = true; hideTip();
}

function setupMatch(diffKey, { menu = false } = {}) {
  state.diffKey = DIFFICULTY[diffKey] ? diffKey : 'normal';
  state.diff = DIFFICULTY[state.diffKey];
  clearMatch();
  // Reset any phantom hover state from the previous match.
  pointer.hover = false; pointer.down = false; pointer.dragging = false; pointer.panning = false; pointer.id = null;
  miniDrag = false;
  state.time = 0; state.wave = 0; state.waveTimer = state.diff.firstWave; state.waveWarned = false;
  state.poolTimers = [state.diff.poolAInterval, state.diff.poolBInterval];
  state.resources = { crystal: START_CRYSTAL, plasma: START_PLASMA };
  state.stats = { kills: 0, trained: 0, built: 0, gathered: 0, unitsLost: 0, buildingsLost: 0 };
  state.rallyMarker = world.createRallyMarker();
  world.overlayRoot.add(state.rallyMarker);

  // Resources first so AI can find them immediately.
  MAP.crystals.forEach(([x, z], i) => addResource('crystal', x, z, { rotation: i * 1.7 }));
  addResource('plasma', MAP.playerVent[0], MAP.playerVent[1], { rotation: 0.4 });
  addResource('plasma', MAP.contestedVent[0], MAP.contestedVent[1], { rotation: 1.8 });

  // Player colony.
  const hq = addBuilding('hq', PLAYER, MAP.playerHQ[0], MAP.playerHQ[1], { instant: true, rotation: 2.15 });
  const hStart = [[-18.6, 12.0], [-18.3, 14.7], [-18.1, 16.6], [-15.0, 17.6]];
  for (const [x, z] of hStart) {
    const h = addUnit('harvester', PLAYER, x, z, { heading: 2.5 });
    assignHarvest(h, nearestResource(h.x, h.z, 'crystal'), { silent: true });
  }
  addUnit('trooper', PLAYER, -11.4, 10.6, { heading: 0.9 });
  addUnit('trooper', PLAYER, -9.7, 10.0, { heading: 0.7 });

  // The Hive.
  const hiveHead = Math.atan2(hq.x - MAP.enemyHive[0], hq.z - MAP.enemyHive[1]);
  const hive = addBuilding('hive', ENEMY, MAP.enemyHive[0], MAP.enemyHive[1], { instant: true, rotation: hiveHead });
  const pools = MAP.enemyPools.map(([x, z], i) => addBuilding('pool', ENEMY, x, z, { instant: true, rotation: hiveHead + (i ? 0.8 : -0.5) }));
  state.objectives = { hiveId: hive.id, poolIds: pools.map((p) => p.id) };
  for (const [x, z, type, heading] of MAP.enemyGuard) {
    addUnit(type, ENEMY, x, z, { heading: heading ?? hiveHead + 0.2 });
  }

  invalidateUI();
  if (menu) {
    state.phase = 'menu'; state.menuT = 0;
    dom.hud.hidden = true; dom.startScreen.hidden = false;
    dom.pauseScreen.hidden = true; dom.helpScreen.hidden = true; dom.endScreen.hidden = true;
    dom.modeHint.hidden = true; dom.alerts.innerHTML = '';
  } else {
    state.phase = 'playing';
    dom.hud.hidden = false; dom.startScreen.hidden = true;
    dom.pauseScreen.hidden = true; dom.helpScreen.hidden = true; dom.endScreen.hidden = true;
    setCam(-11.5, 9.2, -0.32, 36, true);
    dom.alerts.innerHTML = '';
    // Start with the Command Center selected so new commanders immediately see
    // the build/train card and the colony's status.
    setSelection([hq], { silent: true });
    alertMsg('Commander on deck — grow the colony and break the Hive.', 'info');
  }
  updateModeHint();
}

function enemyStructuresAlive() {
  return state.entities.filter((e) => e.alive && e.kind === 'building' && e.team === ENEMY);
}

function spawnWave() {
  const hive = state.byId.get(state.objectives.hiveId);
  if (!hive || !hive.alive) return;
  const n = state.wave;
  const crawlers = 2 + Math.min(8, Math.ceil(n * 1.2));
  const spitters = n >= 2 ? Math.min(4, Math.floor(n / 2)) : 0;
  const behemoths = n >= 4 ? Math.min(3, Math.floor((n - 1) / 3)) : 0;
  const list = [];
  for (let i = 0; i < crawlers; i++) list.push('crawler');
  for (let i = 0; i < spitters; i++) list.push('spitter');
  for (let i = 0; i < behemoths; i++) list.push('behemoth');
  const hq = nearestHQ();
  const target = hq || { x: MAP.playerHQ[0], z: MAP.playerHQ[1] };
  const activeEnemies = state.entities.filter((e) => e.alive && e.kind === 'unit' && e.team === ENEMY).length;
  const limit = 62;
  let spawned = 0;
  for (let i = 0; i < list.length && activeEnemies + spawned < limit; i++) {
    const type = list[i];
    const a = (i / Math.max(1, list.length)) * TAU + state.wave * 0.6;
    const r = 5.2 + (i % 3) * 0.7;
    const p = clampWorld(hive.x + Math.sin(a) * r, hive.z + Math.cos(a) * r, UNIT_TYPES[type].radius + 0.2);
    const heading = Math.atan2(target.x - p.x, target.z - p.z);
    addUnit(type, ENEMY, p.x, p.z, { heading, order: { type: 'attackMove', x: target.x, z: target.z } });
    spawned++;
  }
  const parts = [`${crawlers} Crawler${crawlers > 1 ? 's' : ''}`];
  if (spitters) parts.push(`${spitters} Spitter${spitters > 1 ? 's' : ''}`);
  if (behemoths) parts.push(`${behemoths} Behemoth${behemoths > 1 ? 's' : ''}`);
  alertMsg(`Hive wave ${state.wave} inbound — ${parts.join(', ')}`, 'danger');
  audio.alert();
  world.spawnPing(hive.x, hive.z, 0xff4fd0, 3.2);
}

function spawnPoolCrawler(pool) {
  const activeEnemies = state.entities.filter((e) => e.alive && e.kind === 'unit' && e.team === ENEMY).length;
  if (activeEnemies >= 62) return;
  // Each Brood Pool maintains a small brood of guards around itself instead of
  // stockpiling an endless swarm while the player is away.
  const guards = state.entities.filter((e) => e.alive && e.kind === 'unit' && e.team === ENEMY && e.type === 'crawler' && dist2(e.x, e.z, pool.x, pool.z) < 8).length;
  if (guards >= 3) return;
  const a = pool.spawnCount * 1.9 + pool.id;
  const r = pool.radius + 1.1;
  const p = clampWorld(pool.x + Math.sin(a) * r, pool.z + Math.cos(a) * r, 0.65);
  pool.spawnCount++;
  const heading = Math.atan2(-pool.x, -pool.z);
  addUnit('crawler', ENEMY, p.x, p.z, { heading });
}

/* --------------------------------- Orders ----------------------------------- */
function assignHarvest(h, node, opts = {}) {
  if (!h || h.type !== 'harvester' || !h.alive) return false;
  if (!node || !node.alive) node = nearestResource(h.x, h.z, node?.type || 'crystal');
  if (!node) { h.order = { type: 'idle' }; return false; }
  const phase = h.carry > 0 ? 'toBase' : 'toNode';
  h.order = { type: 'harvest', node, phase, timer: 0, pendingNode: phase === 'toBase' ? node : null };
  if (!opts.silent) { audio.ack(); }
  return true;
}

function moveUnitToward(u, tx, tz, dt, mul = 1) {
  const dx = tx - u.x, dz = tz - u.z, d = Math.hypot(dx, dz);
  if (d < 0.06) return true;
  const step = Math.min(d, u.def.speed * mul * dt);
  u.x += dx / d * step; u.z += dz / d * step;
  u.moving = true;
  face(u, tx, tz, dt, 13);
  return step >= d - 0.001;
}

function findAcquire(u) {
  if (!u.def.damage) return null;
  const range = u.def.acquire || (u.def.range + 2);
  const foe = u.team === PLAYER ? ENEMY : PLAYER;
  let best = null, bs = Infinity;
  for (const e of state.entities) {
    if (!e.alive || e.kind === 'resource' || e.team !== foe) continue;
    const d = dist2(u.x, u.z, e.x, e.z) - e.radius * 0.75;
    if (d > range) continue;
    const score = d + (u.team === PLAYER && e.kind === 'building' ? 2.0 : 0);
    if (score < bs) { bs = score; best = e; }
  }
  return best;
}

function attackRange(def, target) { return def.range + target.radius * 0.75; }

function updateHarvest(h, o, dt) {
  if (o.phase === 'toBase') {
    const hq = nearestHQ();
    if (!hq) { h.order = { type: 'idle' }; return; }
    const keep = hq.radius + h.radius + 0.9;
    const d = dist2(h.x, h.z, hq.x, hq.z);
    if (d <= keep + 0.55) {
      if (h.carry > 0) {
        state.resources[h.carryType] += h.carry;
        state.stats.gathered += h.carry;
        bumpResource(h.carryType);
        h.carry = 0; h.carryType = null;
        const c = h.mesh.userData.cargo; if (c) c.visible = false;
      }
      let next = o.pendingNode || o.node;
      o.pendingNode = null;
      if (!next || !next.alive) next = nearestResource(h.x, h.z, next?.type || 'crystal');
      if (!next) { h.order = { type: 'idle' }; return; }
      o.node = next; o.phase = 'toNode';
    } else {
      moveUnitToward(h, hq.x, hq.z, dt, 1);
    }
    return;
  }
  let node = o.node;
  if (!node || !node.alive) {
    node = nearestResource(h.x, h.z, node?.type || 'crystal');
    o.node = node;
    if (!node) { h.order = { type: 'idle' }; return; }
    o.phase = 'toNode';
  }
  if (o.phase === 'toNode') {
    const keep = node.radius + h.radius + 0.5;
    const d = dist2(h.x, h.z, node.x, node.z);
    if (d <= keep + 0.6) {
      o.phase = 'mining';
      o.timer = MINE_TIME[node.type];
      face(h, node.x, node.z, dt, 6);
    } else {
      moveUnitToward(h, node.x, node.z, dt, 1);
    }
    return;
  }
  if (o.phase === 'mining') {
    face(h, node.x, node.z, dt, 8);
    o.timer -= dt;
    if (o.timer <= 0) {
      let take = HARVEST_YIELD[node.type];
      h.carryType = node.type;
      if (node.type === 'crystal') {
        take = Math.min(take, node.amount);
        node.amount -= take;
        const c = h.mesh.userData.cargo; if (c) c.visible = true;
        if (node.amount <= 0) {
          node.alive = false;
          world.spawnPing(node.x, node.z, 0x7de9ff, 2.6);
          alertMsg('Crystal field depleted.', 'warn');
        }
      } else {
        const c = h.mesh.userData.cargo; if (c) c.visible = false;
      }
      h.carry = take;
      o.phase = 'toBase';
    }
  }
}

function updateUnit(u, dt) {
  u.moving = false;
  u.cd = Math.max(0, u.cd - dt);
  const o = u.order;
  const def = u.def;

  if (o.type === 'harvest') { updateHarvest(u, o, dt); return; }

  if (o.type === 'idle') {
    if (def.damage > 0) {
      const t = findAcquire(u);
      if (t) u.order = { type: 'attack', target: t, resume: null, auto: true };
    } else if (u.team === ENEMY) {
      face(u, 0, 0, dt, 1);
    }
    return;
  }

  if (o.type === 'move') {
    if (moveUnitToward(u, o.x, o.z, dt, 1)) u.order = { type: 'idle' };
    return;
  }

  if (o.type === 'attackMove') {
    if (def.damage > 0) {
      const t = findAcquire(u);
      if (t) {
        u.order = { type: 'attack', target: t, resume: { type: 'attackMove', x: o.x, z: o.z }, auto: true };
        return;
      }
    }
    if (moveUnitToward(u, o.x, o.z, dt, 1)) u.order = { type: 'idle' };
    return;
  }

  if (o.type === 'attack') {
    const target = o.target;
    if (!target || !target.alive) {
      if (o.resume) u.order = { ...o.resume };
      else { u.order = { type: 'idle' }; }
      return;
    }
    const d = dist2(u.x, u.z, target.x, target.z);
    const reach = attackRange(def, target);
    if (d > reach) {
      moveUnitToward(u, target.x, target.z, dt, 1);
    } else {
      face(u, target.x, target.z, dt, 12);
      if (u.cd <= 0) {
        fireAttack(u, target);
        u.cd = def.cooldown * (0.9 + Math.random() * 0.16);
      }
    }
  }
}

/* -------------------------------- Buildings --------------------------------- */
function spawnPointFor(b, unitDef) {
  const target = b.rally || { x: MAP.playerSpawn[0], z: MAP.playerSpawn[1] };
  let dx = target.x - b.x, dz = target.z - b.z;
  const len = Math.hypot(dx, dz);
  if (len < 0.3) { dx = 0; dz = 1; } else { dx /= len; dz /= len; }
  const side = ((b.spawnCount % 2) ? 1 : -1) * Math.ceil(b.spawnCount / 2) * 0.2;
  b.spawnCount++;
  const ca = Math.cos(side), sa = Math.sin(side);
  const rx = dx * ca - dz * sa, rz = dx * sa + dz * ca;
  const d = b.radius + unitDef.radius + 0.95;
  return clampWorld(b.x + rx * d, b.z + rz * d, unitDef.radius + 0.15);
}

function spawnFromBuilding(b, type) {
  const def = UNIT_TYPES[type];
  const p = spawnPointFor(b, def);
  const u = addUnit(type, PLAYER, p.x, p.z, { heading: b.heading });
  if (type === 'harvester') {
    assignHarvest(u, nearestResource(u.x, u.z, 'crystal'), { silent: true });
  } else if (b.rally) {
    u.order = { type: 'move', x: b.rally.x, z: b.rally.z };
  } else {
    u.order = { type: 'move', x: p.x, z: p.z };
  }
  state.stats.trained++;
  return u;
}

function updateBuilding(b, dt) {
  const def = b.def;
  if (b.constructing) {
    b.buildProgress = Math.min(1, b.buildProgress + dt / def.buildTime);
    b.mesh.scale.y = 0.16 + 0.84 * b.buildProgress;
    const targetHp = Math.round(b.maxHp * (0.12 + 0.88 * b.buildProgress));
    b.hp = Math.min(b.maxHp, Math.max(b.hp, targetHp));
    if (b.buildProgress >= 1) {
      b.constructing = false; b.mesh.scale.y = 1; b.hp = b.maxHp;
      if (b.team === PLAYER) {
        state.stats.built++;
        audio.complete();
        alertMsg(`${def.name} online.`, 'good');
        invalidateUI();
      }
    }
    return;
  }
  if (b.team === PLAYER && b.queue.length) {
    const type = b.queue[0];
    const ud = UNIT_TYPES[type];
    b.prodTime += dt;
    if (b.prodTime >= ud.buildTime) {
      b.queue.shift();
      b.prodTime = 0;
      const u = spawnFromBuilding(b, type);
      audio.complete();
      spawnPointPing(u.x, u.z);
      invalidateUI();
    }
  } else if (b.team === PLAYER) {
    b.prodTime = 0;
  }
  if (def.damage > 0) updateTurret(b, dt);
}

function spawnPointPing(x, z) { world.spawnPing(x, z, 0x6dffb0, 1.35); }

function updateTurret(b, dt) {
  const def = b.def;
  b.cd = Math.max(0, b.cd - dt);
  const turret = b.mesh.userData.turret;
  let target = null, bd = Infinity;
  const foe = b.team === PLAYER ? ENEMY : PLAYER;
  for (const e of state.entities) {
    if (!e.alive || e.kind === 'resource' || e.team !== foe) continue;
    const d = dist2(b.x, b.z, e.x, e.z) - e.radius * 0.75;
    if (d <= def.range && d < bd) { bd = d; target = e; }
  }
  if (turret) {
    let want = 0;
    if (target) want = Math.atan2(target.x - b.x, target.z - b.z) - b.heading;
    let diff = Math.atan2(Math.sin(want - b.turretAngle), Math.cos(want - b.turretAngle));
    b.turretAngle += diff * Math.min(1, dt * 9);
    turret.rotation.y = b.turretAngle;
  }
  if (target && b.cd <= 0) {
    fireProjectile(b, target, def.projectile || 'laser', def.damage * b.attackScale);
    b.cd = def.cooldown;
  }
}

/* --------------------------------- Combat ----------------------------------- */
function fireAttack(attacker, target) {
  const def = attacker.def;
  const dmg = (def.damage || 0) * attacker.attackScale;
  if (def.projectile) {
    fireProjectile(attacker, target, def.projectile, dmg);
  } else {
    damageEntity(target, dmg, attacker);
    const color = attacker.team === PLAYER ? 0x9fe8ff : 0xff78c8;
    world.spawnHit(target.x, targetCenterY(target), target.z, color, attacker.type === 'behemoth' ? 1.3 : 0.75);
    audio.hit();
  }
}

function removeProjectileAt(index) {
  const p = state.projectiles[index];
  world.fxRoot.remove(p.mesh);
  p.mesh.material?.dispose();
  for (const c of p.mesh.children) {
    if (c.isSprite) { c.material?.map?.dispose(); c.material?.dispose(); }
  }
  state.projectiles.splice(index, 1);
}

function fireProjectile(attacker, target, kind, damage) {
  const def = attacker.def;
  const startY = attacker.kind === 'building' ? 2.05 : (attacker.type === 'juggernaut' ? 1.25 : attacker.type === 'warden' ? 1.3 : attacker.type === 'spitter' ? 1.2 : 0.95);
  const fx = Math.sin(attacker.heading), fz = Math.cos(attacker.heading);
  const reach = attacker.kind === 'building' ? attacker.radius * 0.55 : 0.45;
  const x = attacker.x + fx * reach, z = attacker.z + fz * reach;
  const mesh = world.createProjectileMesh(kind);
  mesh.position.set(x, startY, z);
  world.fxRoot.add(mesh);
  const speed = def.projectileSpeed || 28;
  const ty = targetCenterY(target);
  state.projectiles.push({
    mesh, kind, x, y: startY, z, target, tx: target.x, ty, tz: target.z, lastY: ty,
    speed, damage, team: attacker.team, splash: def.splash || 0, dist: 0, total: Math.max(0.1, Math.hypot(target.x - x, ty - startY, target.z - z))
  });
  if (kind === 'shell') { audio.shell(); world.spawnHit(x, startY, z, 0xffc27a, 1.4); }
  else if (kind === 'laser') audio.laser();
  else if (kind === 'acid') audio.acid();
}

function updateProjectiles(dt) {
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    const t = p.target;
    if (t && t.alive) { p.tx = t.x; p.tz = t.z; p.ty = targetCenterY(t); p.lastY = p.ty; }
    const dx = p.tx - p.x, dy = p.ty - p.y, dz = p.tz - p.z;
    const d = Math.hypot(dx, dy, dz);
    const step = p.speed * dt;
    if (d <= step + 0.2) {
      impactProjectile(p);
      removeProjectileAt(i);
      continue;
    }
    p.x += dx / d * step; p.y += dy / d * step; p.z += dz / d * step;
    p.dist += step;
    let oy = 0;
    if (p.kind === 'shell') oy = Math.sin(clamp(p.dist / p.total, 0, 1) * Math.PI) * 2.1;
    else if (p.kind === 'acid') oy = Math.sin(clamp(p.dist / p.total, 0, 1) * Math.PI) * 1.0;
    p.mesh.position.set(p.x, p.y + oy, p.z);
    if (p.kind === 'bullet' || p.kind === 'laser') p.mesh.lookAt(p.tx, p.ty, p.tz);
  }
}

function impactProjectile(p) {
  const t = p.target;
  if (p.kind === 'shell') {
    world.spawnExplosion(p.tx, p.ty, p.tz, 0xffa24d, 1.25);
    audio.explosion(1.0);
    const foes = state.entities.filter((e) => e.alive && e.kind !== 'resource' && e.team !== p.team);
    if (t && t.alive) damageEntity(t, p.damage, null);
    for (const e of foes) {
      if (e === t) continue;
      if (dist2(p.tx, p.tz, e.x, e.z) <= p.splash + e.radius) damageEntity(e, p.damage * 0.65, null);
    }
    return;
  }
  if (!t || !t.alive) return;
  if (p.kind === 'plasma') world.spawnHit(p.tx, p.ty, p.tz, 0x7feaff, 1.55);
  else if (p.kind === 'acid') world.spawnHit(p.tx, p.ty, p.tz, 0xa9ff4d, 1.05);
  else if (p.kind === 'laser') world.spawnHit(p.tx, p.ty, p.tz, 0x9ff6ff, 0.75);
  else world.spawnHit(p.tx, p.ty, p.tz, 0xffe3b0, 0.45);
  damageEntity(t, p.damage, null);
}

function damageEntity(target, amount, source) {
  if (!target || !target.alive || target.kind === 'resource') return;
  target.hp -= amount;
  if (target.hp <= 0) { target.hp = 0; killEntity(target, source); }
}

function killEntity(e) {
  if (!e.alive) return;
  e.alive = false;
  const size = e.kind === 'building' ? (e.type === 'hq' || e.type === 'hive' ? 1.9 : 1.35) : (e.type === 'behemoth' ? 1.2 : 0.7);
  const color = e.team === ENEMY ? (e.type === 'hive' || e.type === 'pool' ? 0xff5fd0 : 0xff8a55) : 0xffa64d;
  world.spawnExplosion(e.x, e.kind === 'building' ? Math.min(2.2, (e.def.height || 2) * 0.42) : targetCenterY(e), e.z, color, size);
  audio.explosion(size);

  if (e.team === ENEMY) {
    state.stats.kills++;
    if (e.def.bounty) {
      state.resources.crystal += e.def.bounty.crystal || 0;
      state.resources.plasma += e.def.bounty.plasma || 0;
      bumpResource(e.def.bounty.plasma ? 'plasma' : 'crystal');
    }
    if (e.kind === 'building') {
      alertMsg(`${e.def.name} destroyed!`, 'good');
      const remaining = enemyStructuresAlive().length;
      if (remaining === 0) endGame('victory');
      else if (e.type === 'hive') alertMsg('Hive Spire down — clear the remaining Brood Pools.', 'warn');
      else alertMsg(`${remaining} Hive structure${remaining === 1 ? '' : 's'} remaining.`, 'info');
      invalidateUI();
    }
  } else if (e.team === PLAYER) {
    if (e.kind === 'unit') {
      state.stats.unitsLost++;
      if (e.type === 'harvester') alertMsg('Harvester lost.', 'warn');
    } else {
      state.stats.buildingsLost++;
      alertMsg(`${e.def.name} lost!`, 'danger');
      if (e.type === 'hq') endGame('defeat');
      invalidateUI();
    }
  }
}

function cleanupDead() {
  let dead = false;
  for (const e of state.entities) if (!e.alive) dead = true;
  if (!dead) return;
  for (const e of state.entities) if (!e.alive) { removeVisual(e); state.byId.delete(e.id); }
  state.entities = state.entities.filter((e) => e.alive);
  if (state.selected.some((e) => !e.alive)) {
    state.selected = state.selected.filter((e) => e.alive);
    invalidateUI();
  }
}

function resolveCollisions() {
  const units = state.entities.filter((e) => e.alive && e.kind === 'unit');
  const solids = state.entities.filter((e) => e.alive && (e.kind === 'building' || e.kind === 'resource'));
  for (const u of units) {
    for (const b of solids) {
      const minD = (b.kind === 'resource' ? b.radius * 0.86 : b.radius * 0.82) + u.radius;
      let dx = u.x - b.x, dz = u.z - b.z, d = Math.hypot(dx, dz);
      if (d < minD) {
        if (d < 0.001) { dx = 1; dz = 0; d = 1; }
        u.x = b.x + dx / d * minD; u.z = b.z + dz / d * minD;
      }
    }
  }
  for (let i = 0; i < units.length; i++) {
    const a = units[i];
    for (let j = i + 1; j < units.length; j++) {
      const b = units[j];
      const minD = (a.radius + b.radius) * 0.9;
      let dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
      if (d < minD) {
        if (d < 0.001) { dx = 1; dz = 0; d = 1; }
        const push = (minD - d) * 0.5;
        a.x -= dx / d * push; a.z -= dz / d * push;
        b.x += dx / d * push; b.z += dz / d * push;
      }
    }
  }
  for (const u of units) {
    const r = Math.hypot(u.x, u.z), lim = WORLD_LIMIT - u.radius;
    if (r > lim) { u.x *= lim / r; u.z *= lim / r; }
  }
}

/* ------------------------------- Simulation --------------------------------- */
function updateTimers(dt) {
  const objectives = state.objectives;
  const hive = state.byId.get(objectives.hiveId);
  if (hive && hive.alive) {
    state.waveTimer -= dt;
    if (!state.waveWarned && state.waveTimer <= 10 && state.waveTimer > 0) {
      state.waveWarned = true;
      alertMsg('Sensors detect a Hive swarm gathering…', 'warn');
    }
    if (state.waveTimer <= 0) {
      state.waveTimer = state.diff.waveInterval;
      state.waveWarned = false;
      state.wave++;
      spawnWave();
    }
  }
  const intervals = [state.diff.poolAInterval, state.diff.poolBInterval];
  for (let i = 0; i < objectives.poolIds.length && i < 2; i++) {
    const pool = state.byId.get(objectives.poolIds[i]);
    if (!pool || !pool.alive) continue;
    state.poolTimers[i] -= dt;
    if (state.poolTimers[i] <= 0) {
      state.poolTimers[i] = intervals[i];
      spawnPoolCrawler(pool);
    }
  }
}

function simulate(dt) {
  state.time += dt;
  for (const e of state.entities) {
    if (!e.alive) continue;
    if (e.kind === 'unit') updateUnit(e, dt);
    else if (e.kind === 'building') updateBuilding(e, dt);
  }
  updateTimers(dt);
  updateProjectiles(dt);
  resolveCollisions();
  cleanupDead();
}

/* -------------------------------- End states -------------------------------- */
function endGame(result) {
  if (state.phase !== 'playing') return;
  state.phase = result;
  state.mode = null; cancelPlacement(true); updateModeHint();
  hideTip();
  const win = result === 'victory';
  dom.endScreen.hidden = false;
  dom.endKicker.textContent = win ? 'MISSION COMPLETE' : 'MISSION FAILED';
  dom.endTitle.textContent = win ? 'VICTORY' : 'DEFEAT';
  dom.endTitle.className = `modal-title big ${win ? 'victory' : 'defeat'}`;
  dom.endCopy.textContent = win
    ? 'The Hive Spire is silent. The colony at Broken Sky will see another dawn.'
    : 'The Command Center has fallen. The Hive sweeps across the frontier — regroup and try again.';
  dom.endStats.innerHTML = [
    [formatTime(state.time), 'Mission Time'],
    [state.stats.kills, 'Hive Kills'],
    [state.stats.trained, 'Units Trained'],
    [state.stats.gathered, 'Resources Mined']
  ].map(([v, l]) => `<div class="end-stat"><b>${v}</b><span>${l}</span></div>`).join('');
  if (win) audio.victory(); else audio.defeat();
}

/* --------------------------------- Alerts ----------------------------------- */
const alertLast = new Map();
function alertMsg(text, kind = 'info') {
  if (state.phase === 'menu') return;
  const now = performance.now();
  if (alertLast.get(text) && now - alertLast.get(text) < 1400) return;
  alertLast.set(text, now);
  const el = document.createElement('div');
  el.className = `alert ${kind}`;
  el.textContent = text;
  dom.alerts.appendChild(el);
  while (dom.alerts.children.length > 3) dom.alerts.firstChild.remove();
  setTimeout(() => el.remove(), 4500);
}
function bumpResource(kind) {
  const el = kind === 'plasma' ? dom.resPlasma : dom.resCrystal;
  const box = el.closest('.res');
  if (!box) return;
  box.classList.remove('is-bumped', 'is-blocked');
  void box.offsetWidth;
  box.classList.add('is-bumped');
}
function flashResource(kind) {
  let box = null;
  if (kind === 'crystal') box = dom.resCrystal.closest('.res');
  else if (kind === 'plasma') box = dom.resPlasma.closest('.res');
  else if (kind === 'supply') box = dom.supplyBox;
  if (!box) return;
  box.classList.remove('is-blocked');
  void box.offsetWidth;
  box.classList.add('is-blocked');
  setTimeout(() => box.classList.remove('is-blocked'), 480);
}

/* ---------------------------- Visual synchronization ------------------------ */
function updateVisuals(dt) {
  state.animTime += dt;
  const t = state.animTime;
  const q = world.camera.quaternion;
  const selSet = new Set(state.selected);
  for (const e of state.entities) {
    if (!e.alive) continue;
    if (e.kind === 'unit') {
      e.mesh.position.set(e.x, 0, e.z);
      e.mesh.rotation.y = e.heading;
      const ud = e.mesh.userData;
      if (e.type === 'crawler') {
        const ph = t * 11 + e.id;
        if (ud.body) ud.body.position.y = 0.5 + Math.sin(ph) * (e.moving ? 0.055 : 0.02);
        if (ud.legs) ud.legs.forEach((leg, i) => { leg.rotation.y = Math.sin(ph + i * 1.7) * (e.moving ? 0.35 : 0.04); });
      } else if (e.type === 'spitter') {
        if (ud.body) ud.body.position.y = Math.sin(t * 2.4 + e.id) * 0.04;
        if (ud.sac) { const s = 1 + Math.sin(t * 3 + e.id) * 0.06; ud.sac.scale.set(0.9 * s, 0.85 * (2 - s), 1.15); }
      } else if (e.type === 'behemoth') {
        if (ud.body) ud.body.position.y = 1.1 + Math.sin(t * 2.1 + e.id) * 0.06;
        if (ud.arms) ud.arms.forEach((arm, i) => { arm.rotation.x = Math.sin(t * 4 + e.id + i * Math.PI) * (e.moving ? 0.23 : 0.05); });
      } else if (e.type === 'harvester') {
        if (ud.beacon) ud.beacon.material.opacity = 0.4 + Math.sin(t * 4 + e.id) * 0.12;
      }
    } else if (e.kind === 'building') {
      const ud = e.mesh.userData;
      if (e.type === 'relay') {
        if (ud.orb) { ud.orb.rotation.y = t * 0.9 + e.id; ud.orb.position.y = 3.45 + Math.sin(t * 1.6 + e.id) * 0.1; }
        if (ud.halo) ud.halo.material.opacity = 0.42 + Math.sin(t * 2 + e.id) * 0.1;
      } else if (e.type === 'hive') {
        if (ud.core) ud.core.scale.set(1 + Math.sin(t * 2.2) * 0.06, 1.1, 0.55 * (1 + Math.sin(t * 2.2) * 0.06));
        if (ud.halo) ud.halo.material.opacity = 0.27 + Math.sin(t * 1.7) * 0.07;
        if (ud.glowCore) ud.glowCore.material.opacity = 0.55 + Math.sin(t * 3.1) * 0.16;
      } else if (e.type === 'pool') {
        if (ud.sacs) ud.sacs.forEach((s, i) => { s.position.y = (s.userData.baseY ?? 0.8) + Math.sin(t * 2.2 + i * 1.3 + e.id) * 0.06; s.scale.y = 1.1 + Math.sin(t * 2.4 + i) * 0.07; });
        if (ud.bubbles) ud.bubbles.forEach((b, i) => { const base = b.userData.baseY ?? 0.6; b.position.y = base + ((t * 0.35 + i * 0.2 + e.id * 0.1) % 1) * 0.9; });
        if (ud.halo) ud.halo.material.opacity = 0.27 + Math.sin(t * 2.2) * 0.07;
      } else if (e.type === 'factory') {
        if (ud.crane) ud.crane.rotation.y = Math.sin(t * 0.7 + e.id) * 0.32;
      } else if (e.type === 'hq') {
        if (ud.radar) ud.radar.rotation.y = t * 0.8;
      }
    }

    // Health bars.
    if (e.bar) {
      const showBar = e.selected || e.hp < e.maxHp - 0.01 || (e.team === ENEMY && e.kind === 'building');
      e.bar.visible = showBar;
      if (showBar) {
        const y = (e.kind === 'building' && e.constructing) ? e.barY * e.mesh.scale.y + 0.2 : e.barY;
        e.bar.position.set(e.x, y, e.z);
        e.bar.quaternion.copy(q);
        const ratio = e.hp / e.maxHp;
        let col;
        if (e.team === ENEMY) col = 0xff4fa3;
        else if (ratio > 0.55) col = 0x6dffb0;
        else if (ratio > 0.28) col = 0xffc14d;
        else col = 0xff5c62;
        world.setBarRatio(e.bar, ratio, col);
      }
    }
    // Selection rings.
    if (e.ring) {
      const sel = selSet.has(e);
      e.ring.visible = sel;
      if (sel) {
        e.ring.position.set(e.x, 0.06, e.z);
        const base = e.kind === 'building' ? e.radius + 0.35 : e.kind === 'resource' ? e.radius * 1.14 : e.radius * 1.45;
        const s = base * (1 + Math.sin(t * 4.2) * 0.025);
        e.ring.scale.set(s, s, s);
        e.ring.rotation.z = t * 0.35;
      }
    }
  }
  const rm = state.rallyMarker;
  if (rm) {
    rm.visible = false;
    const primary = state.selected[0];
    if (primary && primary.alive && state.phase === 'playing' && primary.kind === 'building' && primary.team === PLAYER && !primary.constructing && primary.rally) {
      rm.visible = true;
      rm.position.set(primary.rally.x, 0, primary.rally.z);
      if (rm.userData.diamond) {
        rm.userData.diamond.rotation.y = t * 1.8;
        rm.userData.diamond.position.y = 1.12 + Math.sin(t * 2.4) * 0.12;
      }
    }
  }
}

/* ----------------------------------- HUD ------------------------------------ */
function setText(el, value) {
  if (!el) return;
  if (ui.text.get(el) !== value) { ui.text.set(el, value); el.textContent = value; }
}
function updateHud() {
  setText(dom.resCrystal, String(Math.floor(state.resources.crystal)));
  setText(dom.resPlasma, String(Math.floor(state.resources.plasma)));
  const used = calcSupplyUsed(), cap = calcSupplyCap();
  setText(dom.supplyUsed, String(used));
  setText(dom.supplyCap, String(cap));
  dom.supplyBox.classList.toggle('is-low', used >= cap);
  setText(dom.gameClock, formatTime(state.time));

  const hive = state.byId.get(state.objectives.hiveId);
  const pools = state.objectives.poolIds.map((id) => state.byId.get(id));
  const aliveCount = (hive && hive.alive ? 1 : 0) + pools.filter((p) => p && p.alive).length;
  setText(dom.objCount, `${3 - aliveCount} / 3`);
  dom.pip1.classList.toggle('is-dead', !(hive && hive.alive));
  dom.pip2.classList.toggle('is-dead', !(pools[0] && pools[0].alive));
  dom.pip3.classList.toggle('is-dead', !(pools[1] && pools[1].alive));
  if (!(hive && hive.alive)) setText(dom.waveInfo, 'Hive Spire neutralized');
  else setText(dom.waveInfo, `Next wave in ${formatTime(Math.ceil(Math.max(0, state.waveTimer)))}`);
}

/* ----------------------------- Selection panel ------------------------------ */
const EMPTY_SELECTION = '<div class="sel-empty"><div class="sel-radar">◎</div><div><strong>NO UNIT SELECTED</strong><span>Left-click or drag to select units. Right-click to move, attack or harvest. Select your Command Center to build.</span></div></div>';

function hpTrackHtml(ratio, cls, hp, maxHp) {
  return `<div class="sel-hp-row"><div class="hp-track ${cls}" id="selHpTrack"><div class="hp-fill" id="selHpFill" style="width:${(clamp(ratio, 0, 1) * 100).toFixed(1)}%"></div></div><span class="hp-num" id="selHpNum">${hp} / ${maxHp}</span></div>`;
}
function prodRowHtml() {
  return '<div class="prod-row" id="selProdRow" hidden><div class="prod-bar"><i id="selProgFill"></i></div><span class="prod-text" id="selProgText"></span><div class="queue-pips" id="selQueuePips" data-len="0"></div></div>';
}
function selectionTagFor(e) {
  if (e.kind === 'resource') return 'RESOURCE';
  if (e.kind === 'building') {
    if (e.team === ENEMY) return 'HIVE STRUCTURE';
    return e.constructing ? 'DEPLOYING' : 'STRUCTURE';
  }
  return e.team === ENEMY ? 'HOSTILE' : 'AEGIS UNIT';
}
function renderSelectionPanel() {
  hideTip();
  const sel = state.selected.filter((e) => e.alive);
  if (!sel.length) {
    dom.selTag.textContent = 'NO SIGNAL';
    dom.selectionBody.innerHTML = EMPTY_SELECTION;
    return;
  }
  const units = sel.filter((e) => e.kind === 'unit');
  if (units.length === sel.length && units.length > 1) {
    const first = units[0], def = first.def;
    const same = units.every((u) => u.type === first.type);
    const hp = units.reduce((s, u) => s + u.hp, 0), maxHp = units.reduce((s, u) => s + u.maxHp, 0);
    const ratio = hp / maxHp;
    const cls = ratio < 0.3 ? 'low' : ratio < 0.62 ? 'mid' : '';
    const fighters = units.filter((u) => u.def.damage > 0);
    const harvesters = units.filter((u) => u.type === 'harvester');
    let stats = `<span>Units <b>${units.length}</b></span>`;
    if (fighters.length) stats += `<span>Damage <b>${Math.round(fighters.reduce((s, u) => s + u.def.damage, 0))}</b></span>`;
    if (harvesters.length) stats += `<span>Harvesters <b>${harvesters.length}</b></span>`;
    stats += '<span>Click a unit to inspect it.</span>';
    dom.selTag.textContent = `${units.length} UNITS`;
    dom.selectionBody.innerHTML = `
      <div class="sel-portrait">${ICONS[def.icon] || ''}<span class="portrait-count">×${units.length}</span></div>
      <div class="sel-info">
        <div class="sel-title-row"><h3 class="sel-name">${same ? `${def.name} Squad` : 'Strike Group'}</h3><span class="sel-role">${same ? def.role : 'Combined force'}</span></div>
        <p class="sel-desc">${same ? def.desc : 'A mixed Aegis detachment. Right-click an enemy to focus your fire, or right-click the ground to move as a group.'}</p>
        ${hpTrackHtml(ratio, cls, Math.ceil(hp), maxHp)}
        <div class="sel-stats">${stats}</div>
      </div>`;
    return;
  }

  const e = sel[0];
  dom.selTag.textContent = selectionTagFor(e);
  if (e.kind === 'resource') {
    const assigned = state.entities.filter((u) => u.alive && u.type === 'harvester' && u.order.type === 'harvest' && u.order.node === e).length;
    const reserve = e.type === 'crystal' ? `${Math.max(0, Math.ceil(e.amount)).toLocaleString('en-US')}` : 'Renewable';
    dom.selectionBody.innerHTML = `
      <div class="sel-portrait resource">${ICONS[e.def.icon] || ''}</div>
      <div class="sel-info">
        <div class="sel-title-row"><h3 class="sel-name">${e.def.name}</h3><span class="sel-role">${e.def.role}</span></div>
        <p class="sel-desc">${e.def.desc}</p>
        <div class="sel-stats"><span>${e.type === 'crystal' ? 'Reserve' : 'Output'} <b>${reserve}</b></span><span>Harvesters assigned <b>${assigned}</b></span><span>Yield <b>${HARVEST_YIELD[e.type]}</b> / trip</span></div>
      </div>`;
    return;
  }

  const def = e.def;
  const enemy = e.team === ENEMY;
  const portraitCls = enemy ? 'enemy' : '';
  const ratio = e.hp / e.maxHp;
  const constructing = e.kind === 'building' && e.constructing;
  const hpCls = enemy ? 'enemy' : constructing ? '' : ratio < 0.3 ? 'low' : ratio < 0.62 ? 'mid' : '';
  let stats = '';
  if (e.kind === 'unit') {
    if (e.type === 'harvester') {
      stats = `<span>Cargo <b>${e.carry} / ${HARVEST_YIELD.crystal}</b></span><span>Speed <b>${def.speed}</b></span><span>Vision <b>${def.vision}</b></span>`;
    } else {
      stats = `<span>Damage <b>${Math.round(def.damage * e.attackScale)}</b></span><span>Range <b>${def.range}</b></span><span>Speed <b>${def.speed}</b></span><span>Vision <b>${def.vision}</b></span>`;
      if (def.bounty) stats += `<span>Bounty <b>${def.bounty.crystal || 0}◆${def.bounty.plasma ? ` ${def.bounty.plasma}●` : ''}</b></span>`;
    }
  } else {
    if (def.supply) stats += `<span>${def.supply > 0 ? 'Supply' : 'Supply'} <b>+${def.supply}</b></span>`;
    if (def.damage) stats += `<span>Damage <b>${Math.round(def.damage * e.attackScale)}</b></span><span>Range <b>${def.range}</b></span>`;
    if (def.vision && !enemy) stats += `<span>Vision <b>${def.vision}</b></span>`;
    if (constructing) stats += `<span>Build time <b>${def.buildTime}s</b></span>`;
  }
  const inlineTag = constructing
    ? '<span class="sel-tag-inline constructing">CONSTRUCTING</span>'
    : enemy ? '<span class="sel-tag-inline enemy">HOSTILE</span>' : '';
  dom.selectionBody.innerHTML = `
    <div class="sel-portrait ${portraitCls}">${ICONS[def.icon] || ''}</div>
    <div class="sel-info">
      <div class="sel-title-row"><h3 class="sel-name">${def.name}${inlineTag}</h3><span class="sel-role">${def.role}</span></div>
      <p class="sel-desc">${def.desc}</p>
      ${hpTrackHtml(ratio, hpCls, Math.ceil(e.hp), e.maxHp)}
      <div class="sel-stats">${stats}</div>
      ${e.kind === 'building' ? prodRowHtml() : ''}
    </div>`;
}

function updateSelectionLive() {
  const sel = state.selected.filter((e) => e.alive);
  if (!sel.length) return;
  const hpFill = $('selHpFill'), hpNum = $('selHpNum'), hpTrack = $('selHpTrack');
  if (hpFill && hpTrack) {
    let hp = 0, maxHp = 0, enemy = false, constructing = false;
    if (sel.length > 1) {
      for (const e of sel) { hp += e.hp; maxHp += e.maxHp; }
    } else {
      const e = sel[0]; hp = e.hp; maxHp = e.maxHp; enemy = e.team === ENEMY;
      constructing = e.kind === 'building' && e.constructing;
    }
    const ratio = clamp(hp / maxHp, 0, 1);
    hpFill.style.width = `${(ratio * 100).toFixed(1)}%`;
    hpNum.textContent = `${Math.ceil(hp)} / ${Math.ceil(maxHp)}`;
    hpTrack.className = `hp-track ${enemy ? 'enemy' : constructing ? '' : ratio < 0.3 ? 'low' : ratio < 0.62 ? 'mid' : ''}`;
  }
  const prodRow = $('selProdRow');
  if (prodRow) {
    const e = sel[0];
    let show = false, progRatio = 0, text = '', queue = [];
    if (sel.length === 1 && e.kind === 'building') {
      if (e.constructing) { show = true; progRatio = e.buildProgress; text = `Constructing ${Math.floor(progRatio * 100)}%`; }
      else if (e.queue.length) {
        show = true; queue = e.queue;
        const t = UNIT_TYPES[e.queue[0]];
        progRatio = clamp(e.prodTime / t.buildTime, 0, 1);
        text = `${t.name} · ${Math.max(0, t.buildTime - e.prodTime).toFixed(1)}s`;
      }
    }
    prodRow.hidden = !show;
    if (show) {
      $('selProgFill').style.width = `${(clamp(progRatio, 0, 1) * 100).toFixed(1)}%`;
      $('selProgText').textContent = text;
      const pips = $('selQueuePips');
      if (pips) {
        const len = String(queue.length);
        if (pips.dataset.len !== len) {
          pips.dataset.len = len;
          pips.innerHTML = queue.map((_, i) => `<span class="${i === 0 ? 'is-building' : ''}"></span>`).join('');
        } else {
          Array.from(pips.children).forEach((c, i) => c.classList.toggle('is-building', i === 0));
        }
      }
    }
  }
}

/* --------------------------------- Minimap ---------------------------------- */
const mini = { cx: 230, cy: 160, r: 148, scale: 148 / MAP_RADIUS };
function worldToMini(x, z) { return { x: mini.cx + x * mini.scale, y: mini.cy + z * mini.scale }; }
function miniToWorld(px, py) { return { x: (px - mini.cx) / mini.scale, z: (py - mini.cy) / mini.scale }; }

function screenPoint(v) {
  const r = dom.canvas.getBoundingClientRect();
  return { x: r.left + (v.x * 0.5 + 0.5) * r.width, y: r.top + (-v.y * 0.5 + 0.5) * r.height, z: v.z };
}

function drawMinimap() {
  const ctx = miniCtx, W = dom.minimap.width, H = dom.minimap.height, cx = mini.cx, cy = mini.cy, R = mini.r;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#040a13';
  ctx.fillRect(0, 0, W, H);
  // decorative tactical grid outside the radar disc
  ctx.strokeStyle = 'rgba(79,227,255,0.055)'; ctx.lineWidth = 1;
  for (let x = 10; x < W; x += 30) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 10; y < H; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
  const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, R);
  g.addColorStop(0, '#10283c'); g.addColorStop(0.55, '#0b1c2e'); g.addColorStop(1, '#071321');
  ctx.fillStyle = g; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

  // terrain contours
  ctx.strokeStyle = 'rgba(98,170,205,0.09)'; ctx.lineWidth = 1;
  for (const rr of [R * 0.33, R * 0.66]) { ctx.beginPath(); ctx.arc(cx, cy, rr, 0, TAU); ctx.stroke(); }
  for (let i = -2; i <= 2; i++) {
    const wx = worldToMini(i * 10, 0).x;
    ctx.beginPath(); ctx.moveTo(wx, cy - R); ctx.lineTo(wx, cy + R); ctx.stroke();
    const wy = worldToMini(0, i * 10).y;
    ctx.beginPath(); ctx.moveTo(cx - R, wy); ctx.lineTo(cx + R, wy); ctx.stroke();
  }
  // central monolith marker
  const mp = worldToMini(MAP.monolith[0], MAP.monolith[1]);
  ctx.save(); ctx.translate(mp.x, mp.y); ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = 'rgba(255,194,77,0.7)'; ctx.lineWidth = 1.4; ctx.strokeRect(-4, -4, 8, 8);
  ctx.restore();

  ctx.restore();

  // camera rectangle calculated from ground ray points
  if (ui.cameraFootprint && ui.cameraFootprint.length === 4) {
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R - 1, 0, TAU); ctx.clip();
    ctx.beginPath();
    ui.cameraFootprint.forEach((p, i) => { const m = worldToMini(p.x, p.z); if (i === 0) ctx.moveTo(m.x, m.y); else ctx.lineTo(m.x, m.y); });
    ctx.closePath();
    ctx.fillStyle = 'rgba(79,227,255,0.075)'; ctx.fill();
    ctx.strokeStyle = 'rgba(130,236,255,0.65)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }

  // resource nodes
  for (const e of state.entities) {
    if (!e.alive || e.kind !== 'resource') continue;
    const p = worldToMini(e.x, e.z);
    if (e.type === 'crystal') {
      ctx.fillStyle = '#59dcff';
      ctx.beginPath(); ctx.moveTo(p.x, p.y - 5); ctx.lineTo(p.x + 4, p.y); ctx.lineTo(p.x, p.y + 5); ctx.lineTo(p.x - 4, p.y); ctx.fill();
    } else {
      ctx.fillStyle = '#b6ff55';
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, TAU); ctx.fill();
    }
  }
  // structures and units
  for (const e of state.entities) {
    if (!e.alive || e.kind === 'resource') continue;
    const p = worldToMini(e.x, e.z);
    const enemy = e.team === ENEMY;
    if (e.kind === 'building') {
      const size = Math.max(6, e.radius * 2 * mini.scale * 0.66);
      ctx.fillStyle = enemy ? 'rgba(255,79,163,0.9)' : 'rgba(79,227,255,0.92)';
      ctx.strokeStyle = enemy ? '#ffd2f0' : '#d7f9ff'; ctx.lineWidth = 1;
      ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
      ctx.strokeRect(p.x - size / 2, p.y - size / 2, size, size);
    } else {
      ctx.fillStyle = enemy ? '#ff6cc0' : (e.type === 'harvester' ? '#ffd166' : '#7ff0ff');
      ctx.beginPath(); ctx.arc(p.x, p.y, enemy ? 2.4 : 2.6, 0, TAU); ctx.fill();
    }
    if (e.selected) {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(p.x, p.y, e.kind === 'building' ? e.radius * 2 * mini.scale * 0.42 + 3 : 5.5, 0, TAU); ctx.stroke();
    }
  }
  // subtle scan line
  const sy = cy - R + ((performance.now() * 0.035) % (R * 2));
  const sg = ctx.createLinearGradient(0, sy - 16, 0, sy + 16);
  sg.addColorStop(0, 'rgba(79,227,255,0)'); sg.addColorStop(0.5, 'rgba(79,227,255,0.08)'); sg.addColorStop(1, 'rgba(79,227,255,0)');
  ctx.fillStyle = sg; ctx.fillRect(cx - R, sy - 16, R * 2, 32);
  // frame ring
  ctx.strokeStyle = 'rgba(102,201,240,0.45)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
  ctx.strokeStyle = 'rgba(102,201,240,0.2)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(cx, cy, R + 4, 0, TAU); ctx.stroke();
}

function updateCameraFootprint() {
  const rect = dom.canvas.getBoundingClientRect();
  const coords = [[rect.left + 2, rect.top + 2], [rect.right - 2, rect.top + 2], [rect.right - 2, rect.bottom - 2], [rect.left + 2, rect.bottom - 2]];
  const pts = [];
  for (const [sx, sy] of coords) {
    const g = groundPointFromScreen(sx, sy);
    if (!g) return;
    pts.push(g);
  }
  ui.cameraFootprint = pts;
}

/* ------------------------------- Command card ------------------------------- */
function currentCommands() {
  const p = state.selected.find((e) => e.alive);
  if (!p) return [];
  if (p.kind === 'building' && p.team === PLAYER) {
    if (p.type === 'hq') return ['train:harvester', 'place:relay', 'place:foundry', 'place:turret', 'place:factory'];
    if (p.type === 'foundry') return ['train:trooper', 'train:juggernaut'];
    if (p.type === 'factory') return ['train:warden'];
    return [];
  }
  if (p.kind === 'unit' && p.team === PLAYER && state.selected.every((e) => e.alive && e.kind === 'unit' && e.team === PLAYER)) {
    const units = selectedUnits();
    const cmds = [];
    if (units.some((u) => u.type === 'harvester')) cmds.push('harvest');
    if (units.some((u) => u.def.damage > 0)) cmds.push('attackMove');
    cmds.push('move', 'stop');
    return cmds;
  }
  return [];
}

function commandState(cmd) {
  const primary = state.selected.find((e) => e.alive);
  if (cmd.kind === 'train') {
    const b = primary;
    const allowed = b && b.kind === 'building' && b.team === PLAYER && (b.type === 'hq' ? cmd.unitType === 'harvester' : (b.def.produces || []).includes(cmd.unitType));
    if (!allowed) return { ok: false, reason: 'Select the matching production structure first.' };
    if (b.constructing) return { ok: false, reason: 'Structure is still under construction.' };
    if (b.queue.length >= 5) return { ok: false, reason: 'Production queue is full (5).' };
    if (!canAfford(cmd.cost)) { const miss = missingCost(cmd.cost); return { ok: false, reason: `Not enough ${miss}.`, flash: miss }; }
    const ud = UNIT_TYPES[cmd.unitType];
    if (calcSupplyUsed() + ud.supply > calcSupplyCap()) return { ok: false, reason: 'Supply blocked — deploy a Supply Relay.', flash: 'supply' };
    return { ok: true };
  }
  if (cmd.kind === 'place') {
    const p = primary;
    if (!p || p.kind !== 'building' || p.team !== PLAYER || p.type !== 'hq' || p.constructing) return { ok: false, reason: 'A completed Command Center is required.' };
    const req = BUILDING_TYPES[cmd.buildType].requires;
    if (req && !hasCompleted(req)) return { ok: false, reason: `Requires a completed ${BUILDING_TYPES[req].name}.` };
    if (!canAfford(cmd.cost)) { const miss = missingCost(cmd.cost); return { ok: false, reason: `Not enough ${miss}.`, flash: miss }; }
    return { ok: true };
  }
  if (cmd.kind === 'target') {
    const units = selectedUnits();
    if (!units.length) return { ok: false, reason: 'No units selected.' };
    if (cmd.id === 'harvest' && !units.some((u) => u.type === 'harvester')) return { ok: false, reason: 'Harvesters are required.' };
    if (cmd.id === 'attackMove' && !units.some((u) => u.def.damage > 0)) return { ok: false, reason: 'No combat units selected.' };
    return { ok: true };
  }
  return { ok: true };
}

function costCardHTML(cost) {
  const c = cost?.crystal || 0, p = cost?.plasma || 0;
  if (!c && !p) return '<span class="c-free">FREE</span>';
  let s = '';
  if (c) s += `<span class="c-crystal">◆${c}</span>`;
  if (p) s += `<span class="c-plasma">●${p}</span>`;
  return s;
}
function costTipHTML(cost) {
  const c = cost?.crystal || 0, p = cost?.plasma || 0;
  if (!c && !p) return '<span class="c-free">No cost</span>';
  let s = '';
  if (c) s += `<span class="c-crystal">◆ ${c} Crystal</span>`;
  if (p) s += `<span class="c-plasma">● ${p} Plasma</span>`;
  return s;
}

function commandSignature() {
  const p = state.selected.find((e) => e.alive);
  const pKey = p ? `${p.id}:${p.constructing ? 'c' : 'o'}:${(p.queue || []).join('.')}:${p.type}` : '-';
  return [
    state.selected.map((e) => e.id).join(','), pKey, state.resources.crystal, state.resources.plasma,
    calcSupplyUsed(), calcSupplyCap(), hasCompleted('foundry') ? 1 : 0,
    state.mode ? state.mode.id : '-', state.placing ? state.placing.type : '-', state.phase
  ].join('|');
}

function renderCommandCard() {
  hideTip();
  const cmds = currentCommands();
  const primary = state.selected.find((e) => e.alive);
  if (!cmds.length) {
    dom.cmdTag.textContent = 'NO COMMANDS';
    dom.commandCard.innerHTML = '<div class="cmd-empty">NO COMMANDS AVAILABLE<br>SELECT A UNIT OR STRUCTURE</div>';
    return;
  }
  dom.cmdTag.textContent = state.placing ? 'DEPLOYING' : primary.kind === 'building' ? primary.def.name.toUpperCase() : 'FIELD ORDERS';
  dom.commandCard.innerHTML = cmds.map((id) => {
    const cmd = COMMAND_DEFS[id];
    const st = commandState(cmd);
    let qty = 0;
    if (cmd.kind === 'train' && primary && primary.queue) qty = primary.queue.filter((q) => q === cmd.unitType).length;
    const cls = ['cmd-btn'];
    if (!st.ok) cls.push('is-disabled');
    if (cmd.id === 'attackMove' || cmd.id === 'move' || cmd.id === 'stop') cls.push(cmd.id === 'stop' ? 'tone-stop' : cmd.id === 'attackMove' ? 'tone-attack' : 'tone-move');
    if ((cmd.kind === 'target' && state.mode && state.mode.id === cmd.id) || (cmd.kind === 'place' && state.placing && state.placing.type === cmd.buildType)) cls.push('is-active');
    return `<button class="${cls.join(' ')}" type="button" data-cmd="${id}" aria-disabled="${st.ok ? 'false' : 'true'}">
      <span class="cmd-ico">${ICONS[cmd.icon] || ''}</span>
      <span class="cmd-copy"><span class="cmd-name">${cmd.label}</span><span class="cmd-cost">${costCardHTML(cmd.cost)}</span></span>
      ${cmd.hotkey ? `<span class="cmd-key">${cmd.hotkey}</span>` : ''}
      ${qty > 0 ? `<span class="cmd-qty">×${qty}</span>` : ''}
    </button>`;
  }).join('');
}

function showTip(btn) {
  const cmd = COMMAND_DEFS[btn.dataset.cmd];
  if (!cmd) return;
  const st = commandState(cmd);
  dom.tooltip.innerHTML = `<strong>${cmd.label}<em>${cmd.hotkey ? `HOTKEY ${cmd.hotkey}` : ''}</em></strong>
    <p>${cmd.desc}</p>
    <div class="tip-cost">${costTipHTML(cmd.cost)}</div>
    ${!st.ok ? `<div class="tip-cost"><span class="c-warn">${st.reason}</span></div>` : ''}`;
  dom.tooltip.hidden = false;
  const r = btn.getBoundingClientRect();
  const tw = dom.tooltip.offsetWidth, th = dom.tooltip.offsetHeight;
  const left = clamp(r.left + r.width / 2 - tw / 2, 8, window.innerWidth - tw - 8);
  let top = r.top - th - 9;
  if (top < 8) top = r.bottom + 8;
  dom.tooltip.style.left = `${left}px`;
  dom.tooltip.style.top = `${top}px`;
}

function runCommand(id, viaKey = false) {
  const cmd = COMMAND_DEFS[id];
  if (!cmd) return;
  const st = commandState(cmd);
  if (!st.ok) {
    alertMsg(st.reason, 'warn'); audio.error();
    if (st.flash) flashResource(st.flash);
    return;
  }
  if (cmd.kind === 'train') { enqueueUnit(state.selected.find((e) => e.alive), cmd.unitType); }
  else if (cmd.kind === 'place') { startPlacement(cmd); }
  else if (cmd.kind === 'target') { startMode(cmd.id); }
  else if (cmd.kind === 'instant' && cmd.id === 'stop') { stopSelected(); audio.click(); }
}

function enqueueUnit(b, unitType) {
  const ud = UNIT_TYPES[unitType];
  state.resources.crystal -= ud.cost.crystal || 0;
  state.resources.plasma -= ud.cost.plasma || 0;
  b.queue.push(unitType);
  if (b.queue.length === 1) b.prodTime = 0;
  audio.click();
  invalidateUI();
}

function stopSelected() {
  for (const u of selectedUnits()) {
    u.order = { type: 'idle' };
    u.moving = false;
  }
}

/* ---------------------------- Placement and modes --------------------------- */
const BEACONS = [[-20.4, 10.8], [-12.2, 19.8], [-5.8, 8.2], [2.6, 0.6], [9.2, 2.4], [9.4, -7.0], [25.2, 4.4], [-8.0, -8.0]];

function canPlaceAt(type, x, z) {
  const def = BUILDING_TYPES[type];
  if (!def) return false;
  if (Math.hypot(x, z) + def.radius * 0.5 > WORLD_LIMIT) return false;
  if (dist2(x, z, MAP.monolith[0], MAP.monolith[1]) < 3.9 + def.radius) return false;
  for (const [bx, bz] of BEACONS) if (dist2(x, z, bx, bz) < 0.8 + def.radius * 0.75) return false;
  for (const e of state.entities) {
    if (!e.alive || (e.kind !== 'building' && e.kind !== 'resource')) continue;
    const minD = def.radius + e.radius + 0.45;
    if (dist2(x, z, e.x, e.z) < minD) return false;
  }
  return true;
}

function defaultRally(x, z) {
  let dx = MAP.monolith[0] - x, dz = MAP.monolith[1] - z;
  const len = Math.hypot(dx, dz) || 1;
  return clampWorld(x + dx / len * 5.5, z + dz / len * 5.5, 1.0);
}

function makeGhost(type) {
  const ghost = buildModel(type);
  const mats = [];
  ghost.traverse((o) => {
    if (o.isMesh) {
      o.material = o.material.clone();
      o.material.transparent = true; o.material.opacity = 0.58; o.material.depthWrite = false;
      o.castShadow = false; o.receiveShadow = false;
      mats.push(o.material);
    } else if (o.isSprite) o.visible = false;
  });
  ghost.userData.mats = mats;
  return ghost;
}

function cancelGhost() {
  if (state.ghost) { world.entityRoot.remove(state.ghost); disposeModel(state.ghost); state.ghost = null; }
  state.placing = null;
}

function cancelPlacement(silent = false) {
  if (!state.placing && !state.ghost) return;
  cancelGhost();
  updateModeHint();
  invalidateUI();
  if (!silent) audio.click();
}

function updateGhostAt(x, z) {
  const pl = state.placing;
  if (!pl || !state.ghost) return;
  const sx = Math.round(x * 4) / 4, sz = Math.round(z * 4) / 4;
  pl.x = sx; pl.z = sz;
  pl.valid = canPlaceAt(pl.type, sx, sz);
  state.ghost.position.set(sx, 0.03, sz);
  for (const m of state.ghost.userData.mats) {
    m.color.setHex(pl.valid ? 0x6fe9ff : 0xff4f6d);
    m.emissive.setHex(pl.valid ? 0x0b536c : 0x761023);
    m.emissiveIntensity = 0.9;
  }
}

function startPlacement(cmd) {
  cancelMode(true);
  cancelPlacement(true);
  const def = BUILDING_TYPES[cmd.buildType];
  state.placing = { type: cmd.buildType, def, cost: cmd.cost, valid: false, x: 0, z: 0 };
  state.ghost = makeGhost(cmd.buildType);
  world.entityRoot.add(state.ghost);
  const p = pointer.world || { x: -9, z: 12 };
  updateGhostAt(p.x, p.z);
  updateModeHint();
  invalidateUI();
  hideTip();
  audio.click();
}

function attemptPlacementAt(x, z) {
  const pl = state.placing;
  if (!pl) return;
  cancelPlacement(true);
  const sx = Math.round(x * 4) / 4, sz = Math.round(z * 4) / 4;
  if (!canPlaceAt(pl.type, sx, sz)) {
    alertMsg('Cannot deploy there — blocked or outside the sector.', 'warn'); audio.error();
    invalidateUI(); return;
  }
  if (!canAfford(pl.cost)) {
    const miss = missingCost(pl.cost);
    alertMsg(`Not enough ${miss}.`, 'warn'); audio.error(); flashResource(miss);
    invalidateUI(); return;
  }
  state.resources.crystal -= pl.cost.crystal || 0;
  state.resources.plasma -= pl.cost.plasma || 0;
  const b = addBuilding(pl.type, PLAYER, sx, sz, { instant: false, rotation: 0 });
  b.rally = defaultRally(sx, sz);
  setSelection([b]);
  audio.place();
  world.spawnPing(sx, sz, 0x4fe3ff, 3.2);
  invalidateUI();
}

function updateModeHint() {
  let text = '';
  if (state.placing) text = `DEPLOY ${state.placing.def.name.toUpperCase()} — left-click open ground to build · right-click to cancel`;
  else if (state.mode) {
    if (state.mode.id === 'attackMove') text = 'ATTACK MOVE — left-click ground or an enemy · right-click to cancel';
    else if (state.mode.id === 'move') text = 'MOVE — left-click destination · right-click to cancel';
    else if (state.mode.id === 'harvest') text = 'HARVEST — left-click a Crystal Field or Plasma Vent · right-click to cancel';
  }
  dom.modeHint.hidden = !text;
  dom.modeHint.textContent = text;
  updateCursor();
}

function startMode(id) {
  const cmd = COMMAND_DEFS[id];
  if (!cmd || cmd.kind !== 'target') return;
  cancelPlacement(true);
  state.mode = cmd;
  updateModeHint();
  invalidateUI();
  audio.click();
}

function cancelMode(silent = false) {
  if (!state.mode) return;
  state.mode = null;
  updateModeHint();
  invalidateUI();
  if (!silent) audio.click();
}

function clearModesAndSelection() {
  if (state.placing) { cancelPlacement(); return; }
  if (state.mode) { cancelMode(); return; }
  if (state.selected.length) { setSelection([]); audio.click(); }
}

/* ------------------------------ Selection & orders --------------------------- */
function formationOffsets(n) {
  if (n <= 1) return [{ x: 0, z: 0 }];
  const k = Math.ceil(Math.sqrt(n)), pts = [];
  for (let i = 0; i < n; i++) pts.push({ x: (i % k - (k - 1) / 2) * 1.25, z: (Math.floor(i / k) - (k - 1) / 2) * 1.25 });
  const mx = pts.reduce((s, p) => s + p.x, 0) / n, mz = pts.reduce((s, p) => s + p.z, 0) / n;
  return pts.map((p) => ({ x: p.x - mx, z: p.z - mz }));
}

function issueMove(point, attackMove = false) {
  const units = selectedUnits();
  if (!units.length || !point) return;
  const offsets = formationOffsets(units.length);
  const center = clampWorld(point.x, point.z, 1.0);
  units.forEach((u, i) => {
    const p = clampWorld(center.x + offsets[i].x, center.z + offsets[i].z, u.radius + 0.5);
    if (attackMove && u.def.damage > 0) u.order = { type: 'attackMove', x: p.x, z: p.z };
    else u.order = { type: 'move', x: p.x, z: p.z };
  });
  world.spawnPing(center.x, center.z, attackMove ? 0xffb054 : 0x4fe3ff, 1.7);
  audio.ack();
}

function issueAttack(target) {
  const units = selectedUnits();
  if (!target || !target.alive || !units.length) return;
  const fighters = units.filter((u) => u.def.damage > 0);
  const workers = units.filter((u) => u.def.damage <= 0);
  if (!fighters.length) {
    alertMsg('Harvesters cannot attack — right-click resources to harvest.', 'warn');
    audio.error(); return;
  }
  for (const u of fighters) u.order = { type: 'attack', target, resume: null };
  for (const u of workers) u.order = { type: 'attackMove', x: target.x, z: target.z };
  world.spawnPing(target.x, target.z, 0xff5d78, 1.9);
  audio.ack();
}

function assignHarvestSelected(node) {
  const hs = selectedUnits().filter((u) => u.type === 'harvester');
  if (!hs.length || !node || node.kind !== 'resource') return false;
  for (const h of hs) assignHarvest(h, node, { silent: true });
  world.spawnPing(node.x, node.z, node.type === 'crystal' ? 0x62e5ff : 0xb6ff55, 2.2);
  audio.ack();
  invalidateUI();
  return true;
}

function setSelection(list, opts = {}) {
  const next = [];
  for (const e of list) if (e && e.alive && !next.includes(e)) next.push(e);
  const changed = next.length !== state.selected.length || next.some((e, i) => e !== state.selected[i]);
  state.selected = next;
  const set = new Set(next);
  for (const e of state.entities) e.selected = set.has(e);
  invalidateUI();
  if (changed && !opts.silent) audio.select();
}

function visiblePlayerUnitsOfType(type) {
  const rect = dom.canvas.getBoundingClientRect();
  const v = new THREE.Vector3();
  const out = [];
  for (const e of state.entities) {
    if (!e.alive || e.kind !== 'unit' || e.team !== PLAYER || e.type !== type) continue;
    v.set(e.x, 0.8, e.z).project(world.camera);
    if (v.z > -1 && v.z < 1 && v.x > -1 && v.x < 1 && v.y > -1 && v.y < 1) out.push(e);
  }
  return out;
}

function selectClick(e, shift, isDouble) {
  if (!isDouble) ui.lastClick = { id: e && e.kind === 'unit' && e.team === PLAYER ? e.id : 0, t: performance.now() };
  if (!e) { if (!shift) setSelection([]); return; }
  if (isDouble) {
    ui.lastClick.id = 0;
    setSelection(visiblePlayerUnitsOfType(e.type));
    return;
  }
  const controllableUnit = e.kind === 'unit' && e.team === PLAYER;
  if (shift && controllableUnit) {
    const current = state.selected.filter((s) => s.alive && s.kind === 'unit' && s.team === PLAYER);
    if (current.includes(e)) setSelection(current.filter((s) => s !== e));
    else setSelection([...current, e]);
  } else {
    setSelection([e]);
  }
}

const _proj = new THREE.Vector3();
function boxSelect(rect, shift) {
  const r = dom.canvas.getBoundingClientRect();
  const left = Math.min(rect.x1, rect.x2), right = Math.max(rect.x1, rect.x2);
  const top = Math.min(rect.y1, rect.y2), bottom = Math.max(rect.y1, rect.y2);
  const picked = [];
  for (const e of state.entities) {
    if (!e.alive || e.kind !== 'unit' || e.team !== PLAYER) continue;
    _proj.set(e.x, 0.8, e.z).project(world.camera);
    if (_proj.z < -1 || _proj.z > 1) continue;
    const sx = r.left + (_proj.x * 0.5 + 0.5) * r.width;
    const sy = r.top + (-_proj.y * 0.5 + 0.5) * r.height;
    if (sx >= left - 8 && sx <= right + 8 && sy >= top - 12 && sy <= bottom + 12) picked.push(e);
  }
  if (shift) {
    const current = state.selected.filter((s) => s.alive && s.kind === 'unit' && s.team === PLAYER);
    setSelection([...current, ...picked]);
  } else {
    setSelection(picked);
  }
}

function setRallyFromPoint(g, targetEntity) {
  const primary = state.selected.find((e) => e.alive);
  const b = primary && primary.kind === 'building' && primary.team === PLAYER ? primary : null;
  if (!b) return false;
  const p = clampWorld(targetEntity ? targetEntity.x : g.x, targetEntity ? targetEntity.z : g.z, 0.8);
  b.rally = { x: p.x, z: p.z };
  world.spawnPing(p.x, p.z, 0xffb054, 1.8);
  audio.ack();
  return true;
}

function handleRightClickAt(clientX, clientY) {
  if (state.placing) { cancelPlacement(); return; }
  if (state.mode) { cancelMode(); return; }
  if (state.phase !== 'playing') return;
  const g = groundPointFromScreen(clientX, clientY);
  const hit = pickEntityAt(clientX, clientY);
  const units = selectedUnits();
  if (units.length) {
    if (hit && hit.kind === 'resource') {
      const hs = units.filter((u) => u.type === 'harvester');
      if (hs.length) { assignHarvestSelected(hit); return; }
    }
    if (hit && hit.team === ENEMY) { issueAttack(hit); return; }
    if (g) issueMove(hit && hit.kind !== 'resource' && hit.team === PLAYER ? { x: hit.x, z: hit.z } : g, false);
    return;
  }
  if (state.selected.length && state.selected[0].kind === 'building' && state.selected[0].team === PLAYER) {
    const p = hit && hit !== state.selected[0] ? { x: hit.x, z: hit.z } : g;
    if (p) setRallyFromPoint(p, hit && hit !== state.selected[0] ? hit : null);
  }
}

function resolveTargetModeAt(modeId, clientX, clientY, hit) {
  const g = groundPointFromScreen(clientX, clientY);
  if (modeId === 'harvest') {
    if (hit && hit.kind === 'resource') {
      if (assignHarvestSelected(hit)) cancelMode(true);
      return true;
    }
    alertMsg('Select a Crystal Field or Plasma Vent.', 'warn'); audio.error();
    return false;
  }
  if (modeId === 'attackMove') {
    if (hit && hit.team === ENEMY) issueAttack(hit);
    else if (g) issueMove(g, true);
    else return false;
    cancelMode(true);
    return true;
  }
  if (modeId === 'move') {
    if (g) issueMove(g, false);
    else if (hit) issueMove({ x: hit.x, z: hit.z }, false);
    else return false;
    cancelMode(true);
    return true;
  }
  return false;
}

function handleLeftClickAt(clientX, clientY, shiftKey) {
  if (state.phase !== 'playing') return;
  const hit = pickEntityAt(clientX, clientY);
  if (state.placing) {
    const g = groundPointFromScreen(clientX, clientY);
    if (g) attemptPlacementAt(g.x, g.z);
    return;
  }
  if (state.mode) { resolveTargetModeAt(state.mode.id, clientX, clientY, hit); return; }
  const now = performance.now();
  const isDouble = !!(hit && hit.kind === 'unit' && hit.team === PLAYER && ui.lastClick.id === hit.id && now - ui.lastClick.t < 330);
  selectClick(hit, shiftKey, isDouble);
}

/* ------------------------------ Picking & pointer --------------------------- */
const raycaster = new THREE.Raycaster();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _ndc = new THREE.Vector2();
const _hitPoint = new THREE.Vector3();
const pointer = { x: window.innerWidth / 2, y: window.innerHeight / 2, down: false, button: 0, sx: 0, sy: 0, id: null, dragging: false, panning: false, px: 0, py: 0, world: null };
let miniDrag = false;

function groundPointFromScreen(clientX, clientY) {
  const r = dom.canvas.getBoundingClientRect();
  _ndc.x = ((clientX - r.left) / r.width) * 2 - 1;
  _ndc.y = -((clientY - r.top) / r.height) * 2 + 1;
  raycaster.setFromCamera(_ndc, world.camera);
  const p = raycaster.ray.intersectPlane(_groundPlane, _hitPoint);
  return p ? { x: p.x, z: p.z } : null;
}

function pickEntityAt(clientX, clientY) {
  const r = dom.canvas.getBoundingClientRect();
  _ndc.x = ((clientX - r.left) / r.width) * 2 - 1;
  _ndc.y = -((clientY - r.top) / r.height) * 2 + 1;
  raycaster.setFromCamera(_ndc, world.camera);
  const roots = state.entities.filter((e) => e.alive && e.mesh).map((e) => e.mesh);
  if (!roots.length) return null;
  const hits = raycaster.intersectObjects(roots, true);
  if (!hits.length) return null;
  let o = hits[0].object;
  while (o && o.userData.entityId === undefined) o = o.parent;
  const id = o ? o.userData.entityId : undefined;
  const e = state.byId.get(id);
  return e && e.alive ? e : null;
}

function updateCursor() {
  if (state.phase !== 'playing') { dom.canvas.style.cursor = 'default'; return; }
  if (state.placing || state.mode) { dom.canvas.style.cursor = 'crosshair'; return; }
  dom.canvas.style.cursor = pointer.hover ? 'pointer' : 'default';
}

function updateMouse(clientX, clientY) {
  pointer.x = clientX; pointer.y = clientY;
  if (state.phase !== 'playing') return;
  if (state.placing) {
    const g = groundPointFromScreen(clientX, clientY);
    if (g) { pointer.world = g; updateGhostAt(g.x, g.z); }
    updateCursor();
    return;
  }
  pointer.hover = !state.mode && !!pickEntityAt(clientX, clientY);
  updateCursor();
}

function panCameraByPixels(dx, dy) {
  const s = cam.tdist / 36 * 0.042;
  const fx = -Math.sin(cam.tyaw), fz = -Math.cos(cam.tyaw);
  const rx = Math.cos(cam.tyaw), rz = -Math.sin(cam.tyaw);
  cam.tx += fx * dy * s - rx * dx * s;
  cam.tz += fz * dy * s - rz * dx * s;
  cam.tx = clamp(cam.tx, -CAM_LIMIT, CAM_LIMIT); cam.tz = clamp(cam.tz, -CAM_LIMIT, CAM_LIMIT);
  const r = Math.hypot(cam.tx, cam.tz);
  if (r > CAM_LIMIT) { cam.tx *= CAM_LIMIT / r; cam.tz *= CAM_LIMIT / r; }
  pointer.world = null;
}

function handleTapAt(clientX, clientY) {
  if (state.phase !== 'playing') return;
  const hit = pickEntityAt(clientX, clientY);
  if (state.placing) { const g = groundPointFromScreen(clientX, clientY); if (g) attemptPlacementAt(g.x, g.z); return; }
  if (state.mode) { resolveTargetModeAt(state.mode.id, clientX, clientY, hit); return; }
  const units = selectedUnits();
  if (units.length) {
    if (hit && hit.kind === 'resource' && units.some((u) => u.type === 'harvester')) { assignHarvestSelected(hit); return; }
    if (hit && hit.team === ENEMY) { issueAttack(hit); return; }
    if (hit) { selectClick(hit, false, false); return; }
    setSelection([]); return;
  }
  if (hit) { selectClick(hit, false, false); return; }
  const primary = state.selected.find((e) => e.alive);
  if (primary && primary.kind === 'building' && primary.team === PLAYER) {
    const g = groundPointFromScreen(clientX, clientY);
    if (g) setRallyFromPoint(g, null);
    return;
  }
  setSelection([]);
}

/* --------------------------------- Camera ----------------------------------- */
function updateCamera(dt) {
  if (state.phase === 'menu') {
    state.menuT += dt;
    const yaw = -0.38 + Math.sin(state.menuT * 0.07) * 0.28;
    const tx = 1.0 + Math.sin(state.menuT * 0.05) * 1.4;
    world.setCamera({ x: tx, z: 0.2 }, yaw, 43, 0.9);
    return;
  }
  if (state.phase === 'playing') {
    const f = { x: -Math.sin(cam.tyaw), z: -Math.cos(cam.tyaw) };
    const r = { x: Math.cos(cam.tyaw), z: -Math.sin(cam.tyaw) };
    const kf = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0);
    const kr = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
    if (kf || kr) {
      const sp = (cam.tdist / 36) * 24 * dt;
      cam.tx += (f.x * kf + r.x * kr) * sp;
      cam.tz += (f.z * kf + r.z * kr) * sp;
      clampCamTarget();
    }
    const rot = (keys.has('KeyX') ? 1 : 0) - (keys.has('KeyZ') ? 1 : 0);
    if (rot) cam.tyaw += rot * 1.45 * dt;
  }
  const k = 1 - Math.exp(-dt * 15);
  cam.x += (cam.tx - cam.x) * k; cam.z += (cam.tz - cam.z) * k;
  cam.yaw += (cam.tyaw - cam.yaw) * k; cam.dist += (cam.tdist - cam.dist) * k;
  cam.tx = clamp(cam.tx, -CAM_LIMIT, CAM_LIMIT); cam.tz = clamp(cam.tz, -CAM_LIMIT, CAM_LIMIT);
  world.setCamera({ x: cam.x, z: cam.z }, cam.yaw, cam.dist, cam.pitch);
}

/* ---------------------------------- UI loop --------------------------------- */
function updateUI(dt) {
  const key = state.selected.map((e) => e.id).join(',');
  if (key !== ui.selKey) {
    ui.selKey = key;
    renderSelectionPanel();
  }
  updateSelectionLive();
  const csig = commandSignature();
  if (csig !== ui.cmdSig) {
    ui.cmdSig = csig;
    renderCommandCard();
  }
  updateHud();
  ui.miniAcc += dt;
  if (ui.miniAcc >= 0.05) {
    ui.miniAcc = 0;
    updateCameraFootprint();
    drawMinimap();
  }
}

/* ------------------------------ Screen controls ----------------------------- */
function togglePause() {
  if (state.phase === 'playing') {
    state.phase = 'paused'; dom.pauseScreen.hidden = false; keys.clear(); hideTip(); audio.click();
  } else if (state.phase === 'paused') {
    state.phase = 'playing'; dom.pauseScreen.hidden = true; audio.click();
  }
}
function openHelp() {
  if (state.phase !== 'playing') return;
  state.phase = 'help'; dom.helpScreen.hidden = false; keys.clear(); hideTip(); audio.click();
}
function closeHelp() {
  if (state.phase !== 'help') return;
  state.phase = 'playing'; dom.helpScreen.hidden = true; audio.click();
}
function startGame(diffKey) {
  audio.unlock();
  keys.clear();
  pointer.down = false; pointer.dragging = false; pointer.panning = false;
  dom.selectionBox.hidden = true;
  setupMatch(diffKey || state.diffKey, { menu: false });
  ui.lastClick = { id: 0, t: 0 };
  audio.ack();
}
function returnToMenu() {
  keys.clear();
  setupMatch(state.diffKey, { menu: true });
}
function updateSoundBtn() {
  const muted = audio.isMuted();
  dom.soundBtn.classList.toggle('is-off', muted);
  dom.soundBtn.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
  dom.soundBtn.title = muted ? 'Sound muted — click to unmute' : 'Sound on/off';
}

/* ---------------------------------- Events ---------------------------------- */
dom.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
dom.canvas.addEventListener('pointerdown', (e) => {
  audio.unlock();
  if (state.phase !== 'playing') return;
  if (e.pointerType === 'mouse' && e.button === 1) {
    e.preventDefault();
    pointer.id = e.pointerId; pointer.panning = true; pointer.px = e.clientX; pointer.py = e.clientY;
    try { dom.canvas.setPointerCapture(e.pointerId); } catch (_) { /* noop */ }
    return;
  }
  if (e.pointerType === 'mouse' && e.button === 2) { e.preventDefault(); handleRightClickAt(e.clientX, e.clientY); return; }
  if (e.pointerType === 'touch') { e.preventDefault(); handleTapAt(e.clientX, e.clientY); return; }
  if (e.button !== 0) return;
  pointer.id = e.pointerId; pointer.down = true; pointer.button = 0;
  pointer.sx = e.clientX; pointer.sy = e.clientY; pointer.x = e.clientX; pointer.y = e.clientY;
  pointer.dragging = false;
  try { dom.canvas.setPointerCapture(e.pointerId); } catch (_) { /* noop */ }
  if (state.placing) { const g = groundPointFromScreen(e.clientX, e.clientY); if (g) updateGhostAt(g.x, g.z); }
});
window.addEventListener('pointermove', (e) => {
  if (pointer.panning && e.pointerId === pointer.id) {
    const dx = e.clientX - pointer.px, dy = e.clientY - pointer.py;
    pointer.px = e.clientX; pointer.py = e.clientY;
    panCameraByPixels(dx, dy);
    return;
  }
  if (state.phase !== 'playing') return;
  if (pointer.down && e.pointerId === pointer.id) {
    pointer.x = e.clientX; pointer.y = e.clientY;
    const dx = e.clientX - pointer.sx, dy = e.clientY - pointer.sy;
    if (Math.hypot(dx, dy) > 6) pointer.dragging = true;
    if (pointer.dragging && !state.mode && !state.placing) {
      dom.selectionBox.hidden = false;
      dom.selectionBox.style.left = `${Math.min(pointer.sx, e.clientX)}px`;
      dom.selectionBox.style.top = `${Math.min(pointer.sy, e.clientY)}px`;
      dom.selectionBox.style.width = `${Math.abs(dx)}px`;
      dom.selectionBox.style.height = `${Math.abs(dy)}px`;
    }
    return;
  }
  updateMouse(e.clientX, e.clientY);
});
window.addEventListener('pointerup', (e) => {
  if (pointer.panning && e.pointerId === pointer.id) {
    pointer.panning = false; pointer.id = null;
    try { dom.canvas.releasePointerCapture(e.pointerId); } catch (_) { /* noop */ }
    return;
  }
  if (!pointer.down || e.pointerId !== pointer.id) return;
  pointer.down = false; pointer.id = null;
  const wasDrag = pointer.dragging; pointer.dragging = false;
  dom.selectionBox.hidden = true;
  try { dom.canvas.releasePointerCapture(e.pointerId); } catch (_) { /* noop */ }
  if (state.phase !== 'playing') return;
  if (wasDrag && !state.mode && !state.placing) {
    boxSelect({ x1: pointer.sx, y1: pointer.sy, x2: e.clientX, y2: e.clientY }, e.shiftKey);
  } else {
    handleLeftClickAt(e.clientX, e.clientY, e.shiftKey);
  }
});
window.addEventListener('pointercancel', () => {
  pointer.down = false; pointer.dragging = false; pointer.panning = false; pointer.id = null;
  dom.selectionBox.hidden = true; miniDrag = false;
});
dom.canvas.addEventListener('wheel', (e) => {
  if (state.phase !== 'playing') return;
  e.preventDefault();
  cam.tdist = clamp(cam.tdist * Math.exp(e.deltaY * 0.0012), 19, 56);
  pointer.world = null;
}, { passive: false });

/* Minimap navigation */
function minimapPick(e) {
  const r = dom.minimap.getBoundingClientRect();
  const px = (e.clientX - r.left) / r.width * dom.minimap.width;
  const py = (e.clientY - r.top) / r.height * dom.minimap.height;
  return miniToWorld(px, py);
}
dom.minimap.addEventListener('contextmenu', (e) => e.preventDefault());
dom.minimap.addEventListener('pointerdown', (e) => {
  if (state.phase !== 'playing') return;
  e.preventDefault();
  miniDrag = true;
  const p = minimapPick(e);
  focusCamera(p.x, p.z);
  audio.click();
  try { dom.minimap.setPointerCapture(e.pointerId); } catch (_) { /* noop */ }
});
dom.minimap.addEventListener('pointermove', (e) => {
  if (!miniDrag) return;
  const p = minimapPick(e);
  focusCamera(p.x, p.z);
});
dom.minimap.addEventListener('pointerup', (e) => {
  miniDrag = false;
  try { dom.minimap.releasePointerCapture(e.pointerId); } catch (_) { /* noop */ }
});
dom.minimap.addEventListener('pointercancel', () => { miniDrag = false; });

/* HUD & overlay buttons */
dom.commandCard.addEventListener('click', (e) => {
  const btn = e.target.closest('.cmd-btn');
  if (btn) runCommand(btn.dataset.cmd);
});
dom.commandCard.addEventListener('pointerover', (e) => {
  const btn = e.target.closest('.cmd-btn');
  if (btn) showTip(btn);
});
dom.commandCard.addEventListener('pointerout', (e) => {
  const btn = e.target.closest('.cmd-btn');
  if (btn && !btn.contains(e.relatedTarget)) hideTip();
});
dom.commandCard.addEventListener('focusin', (e) => {
  const btn = e.target.closest('.cmd-btn');
  if (btn) showTip(btn);
});
dom.commandCard.addEventListener('focusout', () => hideTip());

dom.startBtn.addEventListener('click', () => startGame(state.diffKey));
document.querySelectorAll('.diff-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.diffKey = btn.dataset.difficulty;
    document.querySelectorAll('.diff-btn').forEach((b) => {
      const on = b === btn;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    audio.unlock(); audio.click();
  });
});
dom.pauseBtn.addEventListener('click', togglePause);
dom.resumeBtn.addEventListener('click', togglePause);
dom.restartBtn.addEventListener('click', () => startGame(state.diffKey));
dom.menuBtn.addEventListener('click', returnToMenu);
dom.helpBtn.addEventListener('click', openHelp);
dom.helpCloseBtn.addEventListener('click', closeHelp);
dom.playAgainBtn.addEventListener('click', () => startGame(state.diffKey));
dom.endMenuBtn.addEventListener('click', returnToMenu);
dom.soundBtn.addEventListener('click', () => { audio.unlock(); audio.toggleMute(); updateSoundBtn(); audio.click(); });

/* Keyboard */
window.addEventListener('keydown', (e) => {
  const tag = e.target && e.target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  if (e.code === 'F1') { e.preventDefault(); if (state.phase === 'playing') openHelp(); else if (state.phase === 'help') closeHelp(); return; }
  if (e.code === 'KeyP' && !e.repeat) {
    if (state.phase === 'playing' || state.phase === 'paused') { e.preventDefault(); togglePause(); }
    return;
  }
  if (state.phase === 'paused') {
    if (e.code === 'Escape' && !e.repeat) togglePause();
    return;
  }
  if (state.phase === 'help') {
    if ((e.code === 'Escape' || e.code === 'Enter') && !e.repeat) closeHelp();
    return;
  }
  if (state.phase !== 'playing') return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyZ', 'KeyX', 'Space'].includes(e.code)) {
    if (e.code !== 'Space') keys.add(e.code);
  }
  if (e.code === 'Escape') { if (!e.repeat) clearModesAndSelection(); return; }
  if (e.code === 'Space') {
    e.preventDefault();
    if (!e.repeat) { const hq = nearestHQ(); if (hq) focusCamera(hq.x, hq.z); }
    return;
  }
  if (/^Digit[1-5]$/.test(e.code)) {
    e.preventDefault();
    if (e.repeat) return;
    const n = e.code.slice(5);
    if (e.shiftKey) {
      const units = selectedUnits();
      if (units.length) { state.groups[n] = units.map((u) => u.id); audio.click(); }
    } else {
      const g = (state.groups[n] || []).map((id) => state.byId.get(id)).filter((u) => u && u.alive && u.kind === 'unit' && u.team === PLAYER);
      if (g.length) {
        setSelection(g, { silent: true });
        audio.select();
        const now = performance.now();
        if (ui.lastGroup && ui.lastGroup.n === n && now - ui.lastGroup.t < 380) {
          const cx = g.reduce((s, u) => s + u.x, 0) / g.length, cz = g.reduce((s, u) => s + u.z, 0) / g.length;
          focusCamera(cx, cz);
        }
        ui.lastGroup = { n, t: now };
      }
    }
    return;
  }
  if (e.repeat) return;
  const key = e.key.length === 1 ? e.key.toUpperCase() : '';
  if (!key) return;
  const cmds = currentCommands();
  const found = cmds.find((id) => COMMAND_DEFS[id].hotkey === key);
  if (found) { e.preventDefault(); runCommand(found); }
});
window.addEventListener('keyup', (e) => { keys.delete(e.code); });
window.addEventListener('blur', () => {
  keys.clear();
  if (pointer.panning) { pointer.panning = false; pointer.id = null; }
});
document.addEventListener('visibilitychange', () => { if (document.hidden && state.phase === 'playing') togglePause(); });
window.addEventListener('resize', () => world.resize());

/* --------------------------------- Main loop -------------------------------- */
const SIM_STEP = 1 / 30;
let lastFrame = performance.now();
let simAccum = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let realDt = (now - lastFrame) / 1000;
  lastFrame = now;
  if (!Number.isFinite(realDt) || realDt < 0) realDt = 0;
  realDt = Math.min(realDt, 0.25);
  world.update(realDt);
  if (state.phase === 'playing') {
    simAccum += realDt;
    let steps = 0;
    while (simAccum >= SIM_STEP && steps < 8 && state.phase === 'playing') {
      simulate(SIM_STEP);
      simAccum -= SIM_STEP;
      steps++;
    }
    if (simAccum >= SIM_STEP) simAccum = 0;
  } else {
    simAccum = 0;
  }
  updateCamera(Math.min(realDt, 0.1));
  updateVisuals(realDt);
  world.render();
  updateUI(realDt);
}

/* ----------------------------------- Init ----------------------------------- */
world.resize();
updateSoundBtn();
setupMatch('normal', { menu: true });
requestAnimationFrame(frame);

// Debug / automation hook (harmless in normal play).
window.__starfall = {
  state, world, cam, UNIT_TYPES, BUILDING_TYPES, DIFFICULTY, COMMAND_DEFS,
  startGame, returnToMenu, togglePause, openHelp, closeHelp,
  runCommand, enqueueUnit, attemptPlacementAt, startPlacement, startMode, cancelPlacement, cancelMode,
  issueMove, issueAttack, assignHarvest, addUnit, addBuilding, addResource, damageEntity, killEntity,
  setSelection, focusCamera, setCam, setupMatch, endGame, updateHud, drawMinimap, spawnWave, updateTimers,
  groundPointFromScreen, pickEntityAt, simulate, updateVisuals, updateUI,
  cameraScreenOf: (e) => { const v = new THREE.Vector3(e.x, 0.8, e.z).project(world.camera); return screenPoint(v); }
};













