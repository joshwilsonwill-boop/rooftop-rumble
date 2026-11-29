// One fighter: position, facing, health, and the move state machine.
// A fighter is idle, walking, jumping, dashing, blocking, attacking (with a
// startup, active and recovery window), stunned by a hit, or knocked out.
// Attacks only connect during their active frames, and only once per swing.
import { ARENA, FLOOR_Y, STEP } from './config.js';

export const POSE = {
  IDLE: 'idle',
  WALK: 'walk',
  JUMP: 'jump',
  DASH: 'dash',
  BLOCK: 'block',
  ATTACK: 'attack',
  HIT: 'hit',
  KO: 'ko',
  WIN: 'win',
};

/** How long a buffered attack waits for its turn, in frames. */
const BUFFER_FRAMES = 9;

export function createFighter(def, x, facing) {
  return {
    def,
    x,
    y: FLOOR_Y,
    vx: 0,
    vy: 0,
    facing,
    health: 100,
    pose: POSE.IDLE,
    /** Frames left in the current pose (attack, hit stun, dash). */
    poseFrames: 0,
    /** Which move is being performed, when pose is attack. */
    moveName: null,
    /** Frames already spent inside the current attack. */
    moveFrame: 0,
    /** Whether this swing has already landed a hit. */
    moveHitDone: false,
    onGround: true,
    blocking: false,
    /** Buffered attack name, waiting for the current move to end. */
    buffered: null,
    bufferedFrames: 0,
    /** Frames of block stun left after a blocked hit. */
    blockStun: 0,
    /** Walk cycle phase, for the leg animation. */
    walkPhase: 0,
    /** Time alive, for the idle bob. */
    age: 0,
  };
}

/** The body box a hit test uses: centre x, feet y, width and height. */
export function bodyBox(f) {
  return {
    left: f.x - f.def.width / 2,
    right: f.x + f.def.width / 2,
    top: f.y - f.def.height,
    bottom: f.y,
  };
}

/**
 * The strike box of an active attack: it starts at the fighter's front edge
 * and reaches out by the move's reach, at chest height.
 */
export function strikeBox(f) {
  const move = f.def.moves[f.moveName];
  if (!move) return null;
  const front = f.x + f.facing * (f.def.width / 2);
  return {
    left: Math.min(front, front + f.facing * move.reach),
    right: Math.max(front, front + f.facing * move.reach),
    top: f.y - f.def.height + 34,
    bottom: f.y - f.def.height + 84,
  };
}

/** True while the fighter is in an attack's active window. */
export function isAttackActive(f) {
  if (f.pose !== POSE.ATTACK || !f.moveName) return false;
  const move = f.def.moves[f.moveName];
  return f.moveFrame >= move.startup && f.moveFrame < move.startup + move.active;
}

/** True while the fighter cannot act: attacking, stunned, dashing or out. */
export function isBusy(f) {
  return (
    f.pose === POSE.ATTACK ||
    f.pose === POSE.HIT ||
    f.pose === POSE.DASH ||
    f.pose === POSE.KO ||
    f.blockStun > 0
  );
}

function startAttack(f, name) {
  const move = f.def.moves[name];
  f.pose = POSE.ATTACK;
  f.moveName = name;
  f.moveFrame = 0;
  f.moveHitDone = false;
  f.poseFrames = move.startup + move.active + move.recovery;
  f.vx = 0;
}

function startDash(f) {
  f.pose = POSE.DASH;
  f.poseFrames = f.def.dashFrames;
  f.vx = f.facing * f.def.dashSpeed;
}

/**
 * One fixed step of a fighter. `keys` is the player's key map, `input` the
 * shared input, `foe` the other fighter. Returns the move name when a new
 * attack starts, so the match can play its sound.
 */
export function stepFighter(f, keys, input, foe) {
  f.age += STEP;
  if (f.pose === POSE.KO || f.pose === POSE.WIN) return null;
  if (f.blockStun > 0) f.blockStun -= 1;

  // Face the foe whenever standing free on the ground.
  if (f.onGround && !isBusy(f)) {
    f.facing = foe.x >= f.x ? 1 : -1;
  }

  // Buffer attacks tapped during another move, so inputs come out when meant.
  for (const name of ['jab', 'kick', 'heavy']) {
    if (input.wasPressed(keys[name])) {
      f.buffered = name;
      f.bufferedFrames = BUFFER_FRAMES;
    }
  }
  if (f.bufferedFrames > 0) f.bufferedFrames -= 1;
  if (f.bufferedFrames === 0) f.buffered = null;

  if (f.pose === POSE.ATTACK) {
    f.moveFrame += 1;
    f.poseFrames -= 1;
    if (f.poseFrames <= 0) {
      f.pose = POSE.IDLE;
      f.moveName = null;
      if (f.buffered) {
        const name = f.buffered;
        f.buffered = null;
        startAttack(f, name);
        return name;
      }
    }
    return null;
  }

  if (f.pose === POSE.HIT) {
    f.poseFrames -= 1;
    f.x += f.vx * STEP;
    if (f.poseFrames <= 0) {
      f.pose = POSE.IDLE;
      f.vx = 0;
    }
    clampToArena(f);
    return null;
  }

  if (f.pose === POSE.DASH) {
    f.poseFrames -= 1;
    f.x += f.vx * STEP;
    if (f.poseFrames <= 0) {
      f.pose = POSE.IDLE;
      f.vx = 0;
    }
    clampToArena(f);
    return null;
  }

  // Standing free: block, jump, dash, attacks, movement.
  f.blocking = f.onGround && input.isHeld(keys.block);
  if (f.blocking) {
    f.pose = POSE.BLOCK;
    f.vx = 0;
  } else if (!f.onGround) {
    f.pose = POSE.JUMP;
  } else {
    f.pose = POSE.IDLE;
  }

  if (f.onGround && !f.blocking && f.blockStun === 0) {
    if (input.wasPressed(keys.jump)) {
      f.vy = -f.def.jumpSpeed;
      f.onGround = false;
      f.pose = POSE.JUMP;
    } else if (input.wasPressed(keys.dash)) {
      startDash(f);
      return null;
    } else if (f.buffered) {
      const name = f.buffered;
      f.buffered = null;
      startAttack(f, name);
      return name;
    }
  }

  // Walk, or drift in the air.
  let dir = 0;
  if (input.isHeld(keys.left)) dir -= 1;
  if (input.isHeld(keys.right)) dir += 1;
  if (f.blocking) dir = 0;
  const speed = f.onGround ? f.def.speed : f.def.speed * 0.75;
  f.vx = dir * speed;
  f.x += f.vx * STEP;
  if (dir !== 0 && f.onGround) {
    f.pose = POSE.WALK;
    f.walkPhase += STEP * 11;
  }

  // Gravity and landing.
  if (!f.onGround) {
    f.vy += f.def.gravity * STEP;
    f.y += f.vy * STEP;
    if (f.y >= FLOOR_Y) {
      f.y = FLOOR_Y;
      f.vy = 0;
      f.onGround = true;
      f.pose = POSE.IDLE;
    }
  }

  clampToArena(f);
  // Fighters cannot pass through each other: push apart on overlap.
  const gap = (f.def.width + foe.def.width) / 2 - 6;
  const dx = f.x - foe.x;
  if (Math.abs(dx) < gap && Math.abs(f.y - foe.y) < 120) {
    const push = (gap - Math.abs(dx)) / 2;
    f.x += (dx >= 0 ? 1 : -1) * push;
    clampToArena(f);
  }
  return null;
}

function clampToArena(f) {
  if (f.x < ARENA.left) f.x = ARENA.left;
  if (f.x > ARENA.right) f.x = ARENA.right;
}

/**
 * Apply a landed hit to `victim`. A front block turns it into chip damage
 * and a short block stun; anything else deals full damage, knockback and
 * hit stun. Returns 'blocked', 'hit' or 'ko'.
 */
export function applyHit(attacker, victim, move) {
  // A block only reads from the front: the victim must face the attacker.
  const facingAttacker = (attacker.x - victim.x) * victim.facing > 0;
  if (victim.blocking && facingAttacker && victim.onGround) {
    victim.health = Math.max(0, victim.health - 1);
    victim.blockStun = 8;
    victim.x += attacker.facing * 26;
    clampToArena(victim);
    if (victim.health <= 0) return 'ko';
    return 'blocked';
  }
  victim.health = Math.max(0, victim.health - move.damage);
  victim.pose = POSE.HIT;
  victim.moveName = null;
  victim.poseFrames = move.weight === 'heavy' ? 22 : move.weight === 'medium' ? 16 : 11;
  victim.vx = attacker.facing * move.knock;
  victim.blocking = false;
  if (victim.health <= 0) {
    victim.pose = POSE.KO;
    victim.poseFrames = 0;
    victim.vx = attacker.facing * 120;
    return 'ko';
  }
  return 'hit';
}
