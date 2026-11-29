// The screenshot scenes behind ?shot=cover|fight|ko|winner. Each one sets
// the real match state to a fixed moment, so the frame is what a real game
// looks like and the same shot always gives the same frame. No randomness
// is involved: the scenes are fixed pictures of real play.
import { POSE } from './fighters.js';
import { SCREENS } from './match.js';

/** Put a fighter in a pose at a spot, facing the other way. */
function poseFighter(f, x, facing, pose, moveName, moveFrame) {
  f.x = x;
  f.facing = facing;
  f.pose = pose;
  f.moveName = moveName || null;
  f.moveFrame = moveFrame || 0;
  f.moveHitDone = false;
  f.vx = 0;
  f.vy = 0;
  f.onGround = true;
  f.blocking = false;
}

export function stageShot(name, state) {
  const match = state.match;
  state.sparks = [];
  state.hitStop = 0;
  state.shake = 0;

  if (name === 'fight') {
    // Mid-fight: Zara's kick is landing on Kofi, sparks flying, health down.
    match.wins = [0, 0];
    match.round = 1;
    match.timer = 41;
    match.screen = SCREENS.FIGHT;
    match.screenFrames = 40;
    const [a, b] = match.fighters;
    a.health = 78;
    b.health = 54;
    poseFighter(a, 560, 1, POSE.ATTACK, 'kick', 11);
    poseFighter(b, 668, -1, POSE.HIT, null, 0);
    b.poseFrames = 12;
    state.sparks.push({
      kind: 'star', x: 640, y: 480, life: 14, maxLife: 14, seed: 1.2, color: '#ffe066',
    });
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      state.sparks.push({
        kind: 'ember', x: 640 + Math.cos(ang) * 20, y: 480 + Math.sin(ang) * 20,
        vx: Math.cos(ang) * 160, vy: Math.sin(ang) * 160 - 40,
        life: 22, maxLife: 28, color: i % 2 ? '#ffe066' : '#ff9a3c',
      });
    }
    return;
  }

  if (name === 'ko') {
    // Round end: Kofi is down, Zara stands in her win pose, K.O. on screen.
    match.wins = [1, 0];
    match.round = 1;
    match.timer = 23;
    match.screen = SCREENS.ROUND_END;
    match.screenFrames = 30;
    match.roundWinner = 0;
    match.roundEndLabel = 'K.O.';
    const [a, b] = match.fighters;
    a.health = 61;
    b.health = 0;
    poseFighter(a, 560, 1, POSE.WIN, null, 0);
    poseFighter(b, 700, -1, POSE.KO, null, 0);
    return;
  }

  if (name === 'winner') {
    // Match end: Zara takes the match 2 rounds to 1.
    match.wins = [2, 1];
    match.round = 3;
    match.timer = 18;
    match.screen = SCREENS.MATCH_END;
    match.screenFrames = 30;
    match.matchWinner = 0;
    const [a, b] = match.fighters;
    a.health = 44;
    b.health = 0;
    poseFighter(a, 360, 1, POSE.WIN, null, 0);
    poseFighter(b, 950, -1, POSE.KO, null, 0);
    return;
  }

  // The cover: the title screen, both fighters in guard stance on the roof.
  match.wins = [0, 0];
  match.round = 1;
  match.timer = 60;
  match.screen = SCREENS.TITLE;
  match.screenFrames = 0;
  const [a, b] = match.fighters;
  a.health = 100;
  b.health = 100;
  poseFighter(a, 300, 1, POSE.IDLE, null, 0);
  poseFighter(b, 980, -1, POSE.IDLE, null, 0);
}
