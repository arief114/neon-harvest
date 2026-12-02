// Neon Harvest — every tunable number lives here, so a wave or a score is one edit away.
export const CONFIG = {
  width: 1280,
  height: 700,
  groundY: 662, // an item crossing this line is a miss (catchables) or harmless dust (hazards)
  playerY: 622, // basket centre
  playerWidth: 132,
  playerHeight: 46,
  playerSpeed: 660, // px per second at full tilt
  playerAccel: 4600, // px per second squared — same-frame response, no float
  lives: 3,
  invulnerableSeconds: 1.6, // after a hit, the basket blinks and cannot be hurt again
  spawn: { baseInterval: 0.62, minInterval: 0.24, perWave: 0.92 },
  fall: { starBase: 155, starPerWave: 15, meteorBase: 235, meteorPerWave: 21 },
  scoring: { star: 10, plum: 25, pearl: 50, lastSecond: 50, closeCall: 25, waveClear: 100 },
  combo: { perLevel: 5, maxMult: 5, feverAt: 10, feverSeconds: 8 },
  wave: { quotaBase: 34, quotaPerWave: 6, breatherSeconds: 2.2 },
  lastSecondPx: 46, // catching a star within this distance of the ground pays LAST-SECOND
  grazePx: 30, // a hazard passing within this distance of the basket pays CLOSE CALL
};

// Spawn mix per wave: share of each hazard/fruit. Wave 1 is gentle; wave 3+ adds comets and embers.
export const WAVE_MIX = [
  { star: 0.62, plum: 0.10, pearl: 0.02, meteor: 0.26, comet: 0.00, ember: 0.00 }, // wave 1
  { star: 0.58, plum: 0.11, pearl: 0.02, meteor: 0.23, comet: 0.06, ember: 0.00 }, // wave 2
  { star: 0.54, plum: 0.11, pearl: 0.02, meteor: 0.21, comet: 0.07, ember: 0.05 }, // wave 3
  { star: 0.50, plum: 0.12, pearl: 0.02, meteor: 0.20, comet: 0.08, ember: 0.08 }, // wave 4+
];

export const COLORS = {
  bgTop: '#160b33',
  bgBottom: '#0a0618',
  gold: '#ffd23f',
  goldDark: '#7a4d00',
  cyan: '#22d3ee',
  magenta: '#f472b6',
  red: '#ff4d6d',
  orange: '#ff7a18',
  lime: '#a3e635',
  white: '#ffffff',
  pearl: '#fff7d6',
  dim: '#9d8fd0',
};
