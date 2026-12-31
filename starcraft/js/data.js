// STARFALL COMMAND — game definitions and balance data.

export const MAP_RADIUS = 31.5;
export const WORLD_LIMIT = 30.4; // unit centres stay inside this radius
export const START_CRYSTAL = 200;
export const START_PLASMA = 75;
export const FACTION = {
  player: { name: 'Aegis Coalition', color: 0x4fe3ff, accent: 0xff8a3d },
  enemy: { name: 'The Hive', color: 0xff4fd0, accent: 0xb8ff4a }
};

// Positions are [x, z] on the battlefield plane.
export const MAP = {
  playerHQ: [-15, 13.5],
  playerVent: [-5.5, 21.2],
  contestedVent: [4.5, -1.0],
  crystals: [
    [-24.6, 9.4], [-26.1, 14.0], [-24.4, 18.7], [-19.0, 22.8],
    [3.8, 22.2], [5.8, 24.1], [2.0, 25.0]
  ],
  enemyHive: [18, -14],
  enemyPools: [[12.2, -18.4], [21.8, -9.4]],
  monolith: [-1.5, 4.5],
  playerSpawn: [-11.4, 10.6],
  enemyGuard: [
    [15.2, -13.0, 'crawler'], [18.4, -10.4, 'crawler'], [21.0, -16.2, 'crawler'],
    [16.4, -18.0, 'crawler'], [14.8, -16.2, 'spitter'], [21.4, -12.4, 'spitter'],
    [15.2, -10.8, 'behemoth']
  ]
};

export const UNIT_TYPES = {
  harvester: {
    name: 'Harvester', role: 'Utility mech', team: 'player', icon: 'harvester',
    cost: { crystal: 50, plasma: 0 }, supply: 1, buildTime: 8, hp: 60,
    speed: 4.8, radius: 0.56, vision: 11, height: 1.35, barWidth: 1.25,
    damage: 0, range: 0, cooldown: 0,
    desc: 'Mines crystal and plasma. Select harvesters and right-click a resource node to reassign them.'
  },
  trooper: {
    name: 'Trooper', role: 'Line infantry', team: 'player', icon: 'trooper',
    cost: { crystal: 50, plasma: 0 }, supply: 1, buildTime: 7, hp: 55,
    speed: 4.4, radius: 0.48, vision: 12, height: 1.35, barWidth: 1.25,
    damage: 8, range: 7.5, cooldown: 0.75, projectile: 'bullet', projectileSpeed: 34,
    acquire: 9.5, desc: 'Reliable rifleman. Cheap, quick to deploy and effective in numbers.'
  },
  juggernaut: {
    name: 'Juggernaut', role: 'Heavy exo-suit', team: 'player', icon: 'juggernaut',
    cost: { crystal: 100, plasma: 30 }, supply: 2, buildTime: 13, hp: 145,
    speed: 3.5, radius: 0.66, vision: 12, height: 1.85, barWidth: 1.45,
    damage: 18, range: 7.0, cooldown: 1.1, projectile: 'plasma', projectileSpeed: 26,
    acquire: 9.5, desc: 'Armoured exo-suit with a plasma cannon. Tough enough to anchor a push.'
  },
  warden: {
    name: 'Warden', role: 'Siege tank', team: 'player', icon: 'warden',
    cost: { crystal: 150, plasma: 75 }, supply: 3, buildTime: 18, hp: 270,
    speed: 3.0, radius: 0.95, vision: 14, height: 1.55, barWidth: 1.9,
    damage: 40, range: 11.0, cooldown: 2.0, projectile: 'shell', projectileSpeed: 22,
    acquire: 12.5, splash: 2.3,
    desc: 'Long-range artillery tank. Shells deal splash damage to clustered enemies.'
  },
  crawler: {
    name: 'Crawler', role: 'Hive swarm', team: 'enemy', icon: 'crawler',
    cost: {}, supply: 1, buildTime: 0, hp: 38, speed: 6.0, radius: 0.48,
    vision: 10, height: 0.95, barWidth: 1.1, damage: 5, range: 1.2, cooldown: 0.8,
    acquire: 10, bounty: { crystal: 4, plasma: 0 }, desc: 'Fast, fragile melee swarmer. Dangerous in packs.'
  },
  spitter: {
    name: 'Spitter', role: 'Hive ranged', team: 'enemy', icon: 'spitter',
    cost: {}, supply: 1, buildTime: 0, hp: 76, speed: 3.8, radius: 0.56,
    vision: 11, height: 1.65, barWidth: 1.25, damage: 11, range: 6.5, cooldown: 1.35,
    projectile: 'acid', projectileSpeed: 18, acquire: 10.5,
    bounty: { crystal: 6, plasma: 2 }, desc: 'Acid-spitting ranged organism. Priority target.'
  },
  behemoth: {
    name: 'Behemoth', role: 'Hive assault', team: 'enemy', icon: 'behemoth',
    cost: {}, supply: 4, buildTime: 0, hp: 270, speed: 3.1, radius: 1.0,
    vision: 12, height: 2.3, barWidth: 1.9, damage: 26, range: 2.0, cooldown: 1.5,
    acquire: 10, bounty: { crystal: 14, plasma: 5 },
    desc: 'A hulking scythe-beast that shrugs off small-arms fire. Focus it down.'
  }
};

export const BUILDING_TYPES = {
  hq: {
    name: 'Command Center', role: 'Primary structure', team: 'player', icon: 'hq',
    cost: {}, buildTime: 0, hp: 1700, radius: 2.75, vision: 15, height: 4.4,
    supply: 12, barWidth: 3.8,
    desc: 'Heart of the Aegis expedition. Trains Harvesters and deploys field structures. If it falls, the colony is lost.'
  },
  relay: {
    name: 'Supply Relay', role: 'Support structure', team: 'player', icon: 'relay',
    cost: { crystal: 50, plasma: 0 }, buildTime: 7, hp: 420, radius: 1.25,
    vision: 9, height: 3.4, supply: 8, barWidth: 2.2,
    desc: 'Beams power to the colony grid, raising the supply cap by 8.'
  },
  foundry: {
    name: 'Foundry', role: 'Production structure', team: 'player', icon: 'foundry',
    cost: { crystal: 120, plasma: 0 }, buildTime: 12, hp: 720, radius: 1.85,
    vision: 10, height: 2.7, barWidth: 2.9, produces: ['trooper', 'juggernaut'],
    desc: 'Assembles Troopers and Juggernauts. Required before a War Factory can be deployed.'
  },
  factory: {
    name: 'War Factory', role: 'Advanced production', team: 'player', icon: 'factory',
    cost: { crystal: 180, plasma: 60 }, buildTime: 16, hp: 960, radius: 2.15,
    vision: 10, height: 3.2, barWidth: 3.2, produces: ['warden'], requires: 'foundry',
    desc: 'Rolls out Warden siege tanks. Requires a completed Foundry.'
  },
  turret: {
    name: 'Sentry Turret', role: 'Defence structure', team: 'player', icon: 'turret',
    cost: { crystal: 75, plasma: 0 }, buildTime: 8, hp: 380, radius: 1.05,
    vision: 12, height: 2.3, barWidth: 2.2, damage: 13, range: 10.0, cooldown: 0.9,
    projectile: 'laser', projectileSpeed: 42,
    desc: 'Automated twin-cannon tower. Shreds Crawlers and outranges Spitters.'
  },
  hive: {
    name: 'Hive Spire', role: 'Hive command organism', team: 'enemy', icon: 'hive',
    cost: {}, buildTime: 0, hp: 950, radius: 3.05, vision: 0, height: 6.2,
    barWidth: 4.4,
    desc: 'The heart of the swarm. It spawns reinforcements for every wave. Destroy it to cut off the Hive.'
  },
  pool: {
    name: 'Brood Pool', role: 'Hive spawner', team: 'enemy', icon: 'pool',
    cost: {}, buildTime: 0, hp: 430, radius: 2.05, vision: 0, height: 1.9,
    barWidth: 3.0,
    desc: 'A living hatchery that births Crawlers. Destroy all Hive structures to win.'
  }
};

export const RESOURCE_TYPES = {
  crystal: {
    name: 'Crystal Field', role: 'Resource node', icon: 'crystal', radius: 2.0, height: 2.2,
    barWidth: 2.2, desc: 'Harvesters extract crystal here. Right-click with Harvesters selected to assign them.'
  },
  plasma: {
    name: 'Plasma Vent', role: 'Resource node', icon: 'plasma', radius: 2.0, height: 1.3,
    barWidth: 2.2, desc: 'A renewable source of plasma. Right-click with Harvesters selected to harvest it.'
  }
};

export const DIFFICULTY = {
  normal: {
    label: 'Normal', firstWave: 34, waveInterval: 34, hiveInterval: 12, poolAInterval: 26,
    poolBInterval: 30, enemyHp: 1.0, enemyDamage: 1.0
  },
  hard: {
    label: 'Hard', firstWave: 28, waveInterval: 27, hiveInterval: 10, poolAInterval: 21,
    poolBInterval: 24, enemyHp: 1.16, enemyDamage: 1.15
  }
};

export const COMMAND_DEFS = {
  'train:harvester': {
    id: 'train:harvester', kind: 'train', unitType: 'harvester', label: 'Harvester', hotkey: 'Q',
    icon: 'harvester', cost: { crystal: 50, plasma: 0 },
    desc: 'Assigns a new Harvester to the nearest crystal field. +1 supply.'
  },
  'place:relay': {
    id: 'place:relay', kind: 'place', buildType: 'relay', label: 'Supply Relay', hotkey: 'W',
    icon: 'relay', cost: { crystal: 50, plasma: 0 },
    desc: 'Raises the supply cap by 8. Place it on open ground near your base.'
  },
  'place:foundry': {
    id: 'place:foundry', kind: 'place', buildType: 'foundry', label: 'Foundry', hotkey: 'E',
    icon: 'foundry', cost: { crystal: 120, plasma: 0 },
    desc: 'Unlocks Troopers and Juggernauts. Required for a War Factory.'
  },
  'place:turret': {
    id: 'place:turret', kind: 'place', buildType: 'turret', label: 'Sentry Turret', hotkey: 'R',
    icon: 'turret', cost: { crystal: 75, plasma: 0 },
    desc: 'Automated defence tower with a 10-unit range.'
  },
  'place:factory': {
    id: 'place:factory', kind: 'place', buildType: 'factory', label: 'War Factory', hotkey: 'T',
    icon: 'factory', cost: { crystal: 180, plasma: 60 },
    desc: 'Produces Warden siege tanks. Requires a completed Foundry.'
  },
  'train:trooper': {
    id: 'train:trooper', kind: 'train', unitType: 'trooper', label: 'Trooper', hotkey: 'Q',
    icon: 'trooper', cost: { crystal: 50, plasma: 0 },
    desc: 'Rifle infantry. Fast to train and dependable in numbers. +1 supply.'
  },
  'train:juggernaut': {
    id: 'train:juggernaut', kind: 'train', unitType: 'juggernaut', label: 'Juggernaut', hotkey: 'W',
    icon: 'juggernaut', cost: { crystal: 100, plasma: 30 },
    desc: 'Armoured plasma exo-suit. A tough frontline unit. +2 supply.'
  },
  'train:warden': {
    id: 'train:warden', kind: 'train', unitType: 'warden', label: 'Warden', hotkey: 'Q',
    icon: 'warden', cost: { crystal: 150, plasma: 75 },
    desc: 'Siege tank with a long-range splash cannon. +3 supply.'
  },
  attackMove: {
    id: 'attackMove', kind: 'target', label: 'Attack Move', hotkey: 'A', icon: 'attackmove',
    cost: {}, desc: 'Units advance to the target point and engage any enemy they meet.'
  },
  move: {
    id: 'move', kind: 'target', label: 'Move', hotkey: 'M', icon: 'move',
    cost: {}, desc: 'Move selected units to a target point without stopping to fight.'
  },
  harvest: {
    id: 'harvest', kind: 'target', label: 'Harvest', hotkey: 'H', icon: 'harvester',
    cost: {}, desc: 'Choose a Crystal Field or Plasma Vent. Selected Harvesters will mine it.'
  },
  stop: {
    id: 'stop', kind: 'instant', label: 'Stop', hotkey: 'S', icon: 'stop', cost: {},
    desc: 'Cancel current orders and hold position.'
  }
};

// Simple inline SVG icon set used by the command card and selection panel.
export const ICONS = {
  crystal: '<svg viewBox="0 0 24 24"><path d="M12 2l6 6-6 14L6 8z" fill="currentColor" opacity=".9"/><path d="M12 2v20M6 8h12" stroke="#06111d" stroke-width="1.2" opacity=".45"/></svg>',
  plasma: '<svg viewBox="0 0 24 24"><path d="M12 2c3 4 6 7 6 11a6 6 0 01-12 0c0-4 3-7 6-11z" fill="currentColor"/><circle cx="10" cy="13" r="1.6" fill="#06111d" opacity=".35"/></svg>',
  supply: '<svg viewBox="0 0 24 24"><path d="M4 18h16M6 18V9l6-5 6 5v9M10 18v-5h4v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  harvester: '<svg viewBox="0 0 24 24"><path d="M5 16l2-8h10l2 8-4 3H9z" fill="currentColor"/><path d="M9 8V5h6v3M3 13l3 2M21 13l-3 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  trooper: '<svg viewBox="0 0 24 24"><path d="M8 4h8l2 6-2 3H8l-2-3z" fill="currentColor"/><path d="M7 15h10v5H7zM4 9v6M20 9v6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  juggernaut: '<svg viewBox="0 0 24 24"><path d="M12 2l8 4v7c0 5-4 8-8 9-4-1-8-4-8-9V6z" fill="currentColor"/><path d="M9 10h6v4H9z" fill="#06111d" opacity=".5"/></svg>',
  warden: '<svg viewBox="0 0 24 24"><path d="M4 15l2-5h12l2 5v4H4z" fill="currentColor"/><path d="M10 13V7h6v6M13 7V3h2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8" cy="19" r="2" fill="currentColor"/><circle cx="16" cy="19" r="2" fill="currentColor"/></svg>',
  crawler: '<svg viewBox="0 0 24 24"><path d="M4 12l6-5 8 2 2 5-5 4-8-1z" fill="currentColor"/><path d="M4 12L1 9M7 15l-3 4M17 9l4-3M19 14l3 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  spitter: '<svg viewBox="0 0 24 24"><path d="M12 3c4 2 6 6 5 10-1 4-4 6-8 5-3-1-4-4-3-7 1-4 4-6 6-8z" fill="currentColor"/><path d="M6 21c2-3 5-5 9-6M12 8l1 3 3 1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  behemoth: '<svg viewBox="0 0 24 24"><path d="M5 13c0-5 4-8 8-8s7 3 7 8c0 4-3 6-7 6s-8-2-8-6z" fill="currentColor"/><path d="M5 12L1 7l2 8M19 12l4-5-2 8" fill="currentColor"/></svg>',
  hq: '<svg viewBox="0 0 24 24"><path d="M3 19h18l-3-8-2-4-4-3-4 3-2 4z" fill="currentColor"/><path d="M9 19v-6h6v6M12 4V1" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  relay: '<svg viewBox="0 0 24 24"><path d="M12 2l5 8-5 4-5-4z" fill="currentColor"/><path d="M12 14v8M7 22h10M6 8h12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  foundry: '<svg viewBox="0 0 24 24"><path d="M3 20V9l5 3V9l5 3V6h8v14z" fill="currentColor"/><path d="M7 16h3v3H7zM14 15h4v4h-4z" fill="#06111d" opacity=".5"/></svg>',
  factory: '<svg viewBox="0 0 24 24"><path d="M3 21V8l5 3V8l5 3V4h8v17z" fill="currentColor"/><path d="M7 17h10v4H7z" fill="#06111d" opacity=".5"/><path d="M17 4V1" stroke="currentColor" stroke-width="2"/></svg>',
  turret: '<svg viewBox="0 0 24 24"><path d="M7 16h10l2 5H5z" fill="currentColor"/><path d="M9 16V9h6v7M12 9V5h8v3h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  pool: '<svg viewBox="0 0 24 24"><path d="M3 16c0-4 4-7 9-7s9 3 9 7-4 6-9 6-9-2-9-6z" fill="currentColor"/><circle cx="9" cy="14" r="2" fill="#06111d" opacity=".45"/><circle cx="15" cy="16" r="1.5" fill="#06111d" opacity=".45"/><path d="M7 8l1-4 2 3M15 8l2-4 1 4" fill="currentColor"/></svg>',
  attackmove: '<svg viewBox="0 0 24 24"><path d="M4 4l7 17 2.5-7.5L21 11z" fill="currentColor"/><path d="M13 13l6 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  move: '<svg viewBox="0 0 24 24"><path d="M3 18l6-8 4 4 7-9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 5h5v5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  stop: '<svg viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/></svg>'
};

export const COMMAND_ORDER = ['harvester', 'relay', 'foundry', 'turret', 'factory'];
export const PRODUCE_ORDER = ['trooper', 'juggernaut'];
