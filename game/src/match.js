// The match: screens, rounds, the clock, hit detection, hit-stop, sparks
// and screen shake. Title, intro, fight, round end and match end, best of
// three rounds, first to two. One fixed step advances everything.
import { FIGHTERS, HIT_STOP, ROUND_SECONDS, ROUNDS_TO_WIN, STEP } from './config.js';
import { applyHit, createFighter, isAttackActive, stepFighter, strikeBox, bodyBox, POSE } from './fighters.js';

export const SCREENS = {
  TITLE: 'title',
  INTRO: 'intro',
  FIGHT: 'fight',
  ROUND_END: 'roundEnd',
  MATCH_END: 'matchEnd',
  PAUSED: 'paused',
};

function spawnSparks(state, x, y, weight, blocked) {
  const count = weight === 'heavy' ? 14 : weight === 'medium' ? 10 : 7;
  state.sparks.push({
    kind: 'star',
    x,
    y,
    life: 14,
    maxLife: 14,
    seed: Math.random() * 6.28,
    color: blocked ? '#9ecfff' : '#ffe066',
  });
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 90 + Math.random() * 220;
    state.sparks.push({
      kind: 'ember',
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 60,
      life: 18 + Math.random() * 10,
      maxLife: 28,
      color: blocked ? '#9ecfff' : Math.random() < 0.5 ? '#ffe066' : '#ff9a3c',
    });
  }
}

export function createMatch() {
  const fighters = [
    createFighter(FIGHTERS[0], 440, 1),
    createFighter(FIGHTERS[1], 840, -1),
  ];
  return {
    screen: SCREENS.TITLE,
    screenFrames: 0,
    fighters,
    round: 1,
    wins: [0, 0],
    timer: ROUND_SECONDS,
    roundWinner: -1,
    roundEndLabel: 'K.O.',
    matchWinner: -1,
    pausedFrom: null,
  };
}

function resetRound(match) {
  const [a, b] = match.fighters;
  const freshA = createFighter(FIGHTERS[0], 440, 1);
  const freshB = createFighter(FIGHTERS[1], 840, -1);
  match.fighters[0] = freshA;
  match.fighters[1] = freshB;
  match.timer = ROUND_SECONDS;
  match.roundWinner = -1;
  match.roundEndLabel = 'K.O.';
}

function boxesOverlap(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function endRound(state, winnerIndex, label) {
  const match = state.match;
  match.screen = SCREENS.ROUND_END;
  match.screenFrames = 0;
  match.roundWinner = winnerIndex;
  match.roundEndLabel = label;
  match.wins[winnerIndex] += 1;
  const loser = match.fighters[1 - winnerIndex];
  if (loser.pose !== POSE.KO) {
    loser.pose = POSE.KO;
    loser.moveName = null;
  }
  const winner = match.fighters[winnerIndex];
  winner.pose = POSE.WIN;
  winner.moveName = null;
  winner.vx = 0;
}

function endMatch(state) {
  const match = state.match;
  match.screen = SCREENS.MATCH_END;
  match.screenFrames = 0;
  match.matchWinner = match.wins[0] >= ROUNDS_TO_WIN ? 0 : 1;
}

/**
 * One fixed step. `input` is the shared input, `keys` the two players' key
 * maps, `sound` the sound hooks. Returns nothing; the state is mutated.
 */
export function stepMatch(state, input, keys, sound) {
  const match = state.match;
  match.screenFrames += 1;

  // Hit-stop freezes the fighters but not the sparks or the shake decay.
  if (state.hitStop > 0) {
    state.hitStop -= 1;
    stepSparks(state);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - 1.5);
    return;
  }

  if (match.screen === SCREENS.TITLE) {
    // Idle fighters sway on the title screen behind the overlay.
    for (const f of match.fighters) f.age += STEP;
    return;
  }

  if (match.screen === SCREENS.PAUSED) return;

  if (match.screen === SCREENS.INTRO) {
    if (match.screenFrames >= 66) {
      match.screen = SCREENS.FIGHT;
      match.screenFrames = 0;
      sound.fight();
    }
    return;
  }

  if (match.screen === SCREENS.FIGHT) {
    if (match.screenFrames < 30) {
      // The FIGHT banner shows for half a second before blows land.
      stepSparks(state);
      return;
    }
    // The clock runs only while both fighters are up.
    match.timer -= STEP;
    if (match.timer <= 0) {
      match.timer = 0;
      const [a, b] = match.fighters;
      if (a.health === b.health) {
        // A drawn round is fought again, no win awarded.
        match.screen = SCREENS.ROUND_END;
        match.screenFrames = 0;
        match.roundWinner = -1;
        match.roundEndLabel = 'DRAW';
        sound.draw();
        return;
      }
      const winner = a.health > b.health ? 0 : 1;
      sound.ko();
      endRound(state, winner, 'TIME UP');
      return;
    }

    const [a, b] = match.fighters;
    const startedA = stepFighter(a, keys[0], input, b);
    const startedB = stepFighter(b, keys[1], input, a);
    if (startedA) sound.swing(a.def.moves[startedA].weight);
    if (startedB) sound.swing(b.def.moves[startedB].weight);

    // Hit detection: an active strike that overlaps the foe's body lands once.
    for (const [attacker, victim] of [[a, b], [b, a]]) {
      if (!isAttackActive(attacker) || attacker.moveHitDone) continue;
      const strike = strikeBox(attacker);
      if (!strike) continue;
      const body = bodyBox(victim);
      if (!boxesOverlap(strike, body)) continue;
      attacker.moveHitDone = true;
      const move = attacker.def.moves[attacker.moveName];
      const result = applyHit(attacker, victim, move);
      const hitX = victim.x - victim.facing * (victim.def.width / 2) * 0.4;
      const hitY = victim.y - victim.def.height + 60;
      spawnSparks(state, hitX, hitY, move.weight, result === 'blocked');
      if (result === 'blocked') {
        state.hitStop = 3;
        sound.block();
      } else {
        state.hitStop = HIT_STOP[move.weight];
        state.shake = move.weight === 'heavy' ? 9 : move.weight === 'medium' ? 6 : 3;
        sound.hit(move.weight);
      }
      if (result === 'ko') {
        sound.ko();
        endRound(state, attacker === a ? 0 : 1, 'K.O.');
        return;
      }
    }
    stepSparks(state);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - 1.5);
    return;
  }

  if (match.screen === SCREENS.ROUND_END) {
    stepSparks(state);
    if (match.screenFrames >= 120) {
      if (match.roundWinner === -1) {
        // A draw: replay the same round number.
        resetRound(match);
        match.screen = SCREENS.INTRO;
        match.screenFrames = 0;
      } else if (match.wins[match.roundWinner] >= ROUNDS_TO_WIN) {
        endMatch(state);
      } else {
        match.round += 1;
        resetRound(match);
        match.screen = SCREENS.INTRO;
        match.screenFrames = 0;
      }
    }
    return;
  }

  if (match.screen === SCREENS.MATCH_END) {
    for (const f of match.fighters) f.age += STEP;
  }
}

function stepSparks(state) {
  for (const s of state.sparks) {
    s.life -= 1;
    if (s.vx !== undefined) {
      s.x += s.vx * STEP;
      s.y += s.vy * STEP;
      s.vy += 500 * STEP;
    }
  }
  state.sparks = state.sparks.filter((s) => s.life > 0);
}

/** Start the match from the title screen. */
export function startMatch(state) {
  const match = state.match;
  match.wins = [0, 0];
  match.round = 1;
  resetRound(match);
  match.screen = SCREENS.INTRO;
  match.screenFrames = 0;
}

/** Pause from the fight, or resume from pause. */
export function togglePause(state) {
  const match = state.match;
  if (match.screen === SCREENS.FIGHT || match.screen === SCREENS.INTRO) {
    match.pausedFrom = match.screen;
    match.screen = SCREENS.PAUSED;
    match.screenFrames = 0;
  } else if (match.screen === SCREENS.PAUSED) {
    match.screen = match.pausedFrom || SCREENS.FIGHT;
    match.screenFrames = 0;
    match.pausedFrom = null;
  }
}
