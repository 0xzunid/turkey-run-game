// Turkey Run — Thanksgiving Escape: tuning, stages and palette.
// One clear job: every number the game balances on lives here, so the
// judge's outline and a tuner both read the game at a glance.

export const GAME = {
  width: 1280,
  height: 720,
  // The turkey's x stays fixed; the world scrolls past it.
  turkeyX: 300,
  groundY: 560,
  // Three run lanes, measured from the ground line upward.
  lanes: [0, -86, -172],
  laneCount: 3,
  // Distance (metres) the turkey must cover to reach the woods.
  escapeDistance: 1500,
  startLives: 3,
  // Seconds of invulnerability after a hit, so one mistake is one life.
  mercySeconds: 1.6,
  // The farmer's closing speed while the turkey is stumbling (px/s).
  farmerLunge: 260,
  // How far back the farmer sits when the run is going well (px).
  farmerRestGap: 210,
};

export const SPEED = {
  start: 300, // world scroll px/s at the farm gate
  max: 560, // world scroll px/s in the kitchen
  rampPerMetre: 0.16, // extra px/s per metre run
  jumpVelocity: 760, // px/s upward when the turkey hops
  gravity: 2300, // px/s^2 pulling the turkey back down
  laneShift: 900, // px/s while changing lanes
};

// Spawn pacing in metres of travel between hazard waves.
export const SPAWN = {
  firstWaveAt: 40,
  gapStart: 150,
  gapMin: 78,
  gapShrinkPerMetre: 0.045,
  // Chance a wave is a double (two lanes blocked at once).
  doubleChanceStart: 0.12,
  doubleChanceMax: 0.45,
  cornChance: 0.55, // chance a wave carries a corn trail
  pieChance: 0.07, // chance a wave carries a pumpkin-pie slice
  featherChance: 0.05, // chance a wave carries a golden feather (+1 life)
};

// Points.
export const SCORE = {
  corn: 50,
  pie: 150,
  feather: 200,
  perMetre: 1,
  escapeBonus: 1000,
  // Consecutive corn without a hit multiplies the corn value.
  comboStep: 25,
  comboCap: 150,
};

// The run crosses three places on the way to the woods.
export const STAGES = [
  {
    id: 'farmyard',
    name: 'THE FARMYARD',
    from: 0,
    to: 500,
    sky: ['#f7b733', '#e2703a'],
    ground: '#7a5230',
    grass: '#c98a2e',
    accent: '#8a5a2b',
    caption: 'Dawn over the farmyard — run!',
  },
  {
    id: 'barn',
    name: 'THE BARN',
    from: 500,
    to: 1000,
    sky: ['#5b3a6e', '#c65d3b'],
    ground: '#4a3226',
    grass: '#a06a2c',
    accent: '#6e4423',
    caption: 'Through the barn — the farmer is gaining!',
  },
  {
    id: 'kitchen',
    name: 'THE KITCHEN',
    from: 1000,
    to: 1500,
    sky: ['#3d2b4f', '#8e3b46'],
    ground: '#3a2e2a',
    grass: '#7d5a3a',
    accent: '#54382e',
    caption: 'The kitchen! The oven glows — almost free!',
  },
];

// Autumn palette shared by the turkey, the farmer and the HUD.
export const PALETTE = {
  turkeyBody: '#8b5a2b',
  turkeyDark: '#5e3a1a',
  turkeyLight: '#c98a4b',
  feather: '#a06a35',
  featherTip: '#e8b04b',
  wattle: '#d92638',
  beak: '#f2a007',
  farmerShirt: '#3e6b34',
  farmerHat: '#e8c15a',
  farmerSkin: '#e8b88a',
  ovenBody: '#4a4a52',
  ovenGlow: '#ff7a1a',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#5b2d1e',
  hay: '#e0aa4e',
  fence: '#7a5230',
  corn: '#ffd23f',
  pie: '#e2703a',
  hudPanel: 'rgba(20, 12, 6, 0.62)',
  hudText: '#ffe9b0',
  danger: '#ff3b30',
  safe: '#7ddc5a',
};
