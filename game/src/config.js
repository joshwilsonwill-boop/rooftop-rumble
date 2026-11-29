// Every tuning number and colour in one place. The arena is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends
// on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Where the fighters' feet stand. */
export const FLOOR_Y = 600;
/** How far left and right a fighter may walk. */
export const ARENA = { left: 70, right: 1210 };
/** Seconds on the round clock. */
export const ROUND_SECONDS = 60;
/** Rounds a fighter must win to take the match. */
export const ROUNDS_TO_WIN = 2;

/** How long a landed hit freezes the action, in frames, by move weight. */
export const HIT_STOP = { light: 4, medium: 6, heavy: 9 };
/** Chip damage a blocked hit still deals. */
export const CHIP_DAMAGE = 1;

/** The font stack: system fonts only, nothing fetched. */
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const PALETTE = {
  skyTop: '#1b1e3a',
  skyMid: '#4a2b52',
  skyLow: '#c65f3c',
  sun: '#ffb347',
  sunGlow: '#ff7a3c',
  farCity: '#2c2440',
  nearCity: '#1d1830',
  roof: '#3a2f2a',
  roofEdge: '#241c18',
  floorLine: '#6b4a35',
  stringLight: '#ffd76a',
  hudBack: '#14101c',
  hudText: '#f5ead6',
  muted: '#b8a98d',
  accent: '#ffd23f',
  spark: '#ffe066',
  sparkHot: '#ffffff',
  timerRing: '#ffd23f',
};

/**
 * One fighter's identity and numbers. Zara is the quick one: shorter reach,
 * faster recovery, lighter hits. Kofi is the heavy one: longer reach, harder
 * hits, slower recovery. The match-up can be learned: Zara wins up close,
 * Kofi wins at range.
 */
export const FIGHTERS = [
  {
    id: 'zara',
    name: 'ZARA',
    fullName: 'Zara the Swift',
    color: '#f2a541',
    dark: '#a8661c',
    trim: '#fff3d6',
    speed: 305,
    jumpSpeed: 800,
    gravity: 2100,
    width: 54,
    height: 148,
    moves: {
      jab: { reach: 72, damage: 5, startup: 5, active: 4, recovery: 9, knock: 90, weight: 'light' },
      kick: { reach: 108, damage: 8, startup: 9, active: 5, recovery: 14, knock: 170, weight: 'medium' },
      heavy: { reach: 128, damage: 13, startup: 15, active: 6, recovery: 22, knock: 300, weight: 'heavy' },
    },
    dashSpeed: 720,
    dashFrames: 10,
  },
  {
    id: 'kofi',
    name: 'KOFI',
    fullName: 'Kofi the Wall',
    color: '#2fa8a0',
    dark: '#14655f',
    trim: '#d6fff8',
    speed: 250,
    jumpSpeed: 740,
    gravity: 2100,
    width: 64,
    height: 158,
    moves: {
      jab: { reach: 80, damage: 6, startup: 6, active: 4, recovery: 11, knock: 110, weight: 'light' },
      kick: { reach: 122, damage: 10, startup: 11, active: 5, recovery: 17, knock: 210, weight: 'medium' },
      heavy: { reach: 142, damage: 16, startup: 18, active: 6, recovery: 26, knock: 360, weight: 'heavy' },
    },
    dashSpeed: 640,
    dashFrames: 12,
  },
];
