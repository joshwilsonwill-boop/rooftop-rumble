// Everything the eye sees: the stage, the two fighters drawn as procedural
// figures, hit sparks, the health bars and timer, round banners and the
// title, pause and winner screens. No images anywhere; every shape is drawn
// in code, and the two fighters differ in silhouette, build and colour.
import { FIELD, FLOOR_Y, FONT, PALETTE, ROUNDS_TO_WIN } from './config.js';
import { drawStage } from './stage.js';
import { POSE } from './fighters.js';
import { BUTTONS } from './input.js';

const TAU = Math.PI * 2;

/** A rounded rectangle, used for limbs and bars. */
function rrect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
  ctx.fill();
}

/** A limb from (x1, y1) to (x2, y2), drawn as a thick round line. */
function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/** Draw one fighter. `time` drives the idle bob and walk cycle. */
function drawFighter(ctx, f, time) {
  const d = f.def;
  const dir = f.facing;
  const cx = f.x;
  const feet = f.y;
  const bob = f.pose === POSE.IDLE ? Math.sin(time * 2.4 + f.x * 0.01) * 2 : 0;
  const crouch = f.pose === POSE.BLOCK ? 10 : 0;
  const hipY = feet - 78 - crouch + bob;
  const shoulderY = feet - 118 - crouch + bob;
  const headY = feet - 138 - crouch + bob;
  const slim = d.id === 'zara';
  const torsoW = slim ? 34 : 46;
  const skin = '#8a5a34';
  const pants = d.dark;

  ctx.save();
  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, FLOOR_Y + 8, 44, 8, 0, 0, TAU);
  ctx.fill();

  if (f.pose === POSE.KO) {
    // Lying flat on the roof, head toward the side that was hit from.
    const len = d.height * 0.95;
    const top = FLOOR_Y - 26;
    ctx.fillStyle = d.color;
    rrect(ctx, cx - len / 2, top, len, 30, 12);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(cx + dir * (len / 2 + 8), top + 15, 15, 0, TAU);
    ctx.fill();
    ctx.fillStyle = d.trim;
    ctx.fillRect(cx + dir * (len / 2 - 6), top + 2, 12, 5);
    ctx.fillStyle = pants;
    rrect(ctx, cx - dir * (len / 2) - 4, top + 4, 26, 12, 5);
    ctx.restore();
    return;
  }

  if (f.pose === POSE.WIN) {
    // One arm raised high, chest out.
    limb(ctx, cx, hipY, cx - dir * 6, shoulderY, torsoW * 0.5, d.color);
    ctx.fillStyle = d.color;
    rrect(ctx, cx - torsoW / 2, shoulderY, torsoW, hipY - shoulderY + 8, 10);
    limb(ctx, cx + dir * 8, shoulderY + 6, cx + dir * 26, shoulderY - 46, 11, skin);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(cx + dir * 28, shoulderY - 52, 9, 0, TAU);
    ctx.fill();
    limb(ctx, cx - dir * 8, shoulderY + 6, cx - dir * 22, shoulderY + 26, 11, skin);
    limb(ctx, cx, hipY, cx - dir * 14, feet - 4, 13, pants);
    limb(ctx, cx, hipY, cx + dir * 14, feet - 4, 13, pants);
    drawHead(ctx, cx, headY, dir, d, skin, time);
    ctx.restore();
    return;
  }

  // Legs.
  const step = f.pose === POSE.WALK ? Math.sin(f.walkPhase) * 16 : 0;
  const step2 = f.pose === POSE.WALK ? Math.sin(f.walkPhase + Math.PI) * 16 : 0;
  if (f.pose === POSE.JUMP) {
    limb(ctx, cx - 6, hipY, cx - dir * 18, hipY + 34, 13, pants);
    limb(ctx, cx + 6, hipY, cx + dir * 20, hipY + 30, 13, pants);
  } else if (f.pose === POSE.ATTACK && f.moveName === 'kick') {
    // Front leg stretched straight out, back leg planted.
    limb(ctx, cx, hipY, cx - dir * 14, feet - 4, 13, pants);
    limb(ctx, cx, hipY, cx + dir * 62, hipY - 26, 13, pants);
    ctx.fillStyle = '#f5ead6';
    ctx.beginPath();
    ctx.arc(cx + dir * 66, hipY - 26, 8, 0, TAU);
    ctx.fill();
  } else if (f.pose === POSE.ATTACK && f.moveName === 'heavy') {
    limb(ctx, cx, hipY, cx - dir * 20, feet - 4, 13, pants);
    limb(ctx, cx, hipY, cx + dir * 22, feet - 4, 13, pants);
  } else {
    limb(ctx, cx - 6, hipY, cx - dir * 12 + step, feet - 4, 13, pants);
    limb(ctx, cx + 6, hipY, cx + dir * 12 + step2, feet - 4, 13, pants);
  }

  // Torso, leaning into the pose.
  const lean = f.pose === POSE.ATTACK && f.moveName === 'heavy' ? dir * 14
    : f.pose === POSE.HIT ? -dir * 12
    : f.pose === POSE.DASH ? dir * 12
    : 0;
  const topX = cx + lean;
  limb(ctx, cx, hipY, topX, shoulderY, torsoW * 0.55, d.color);
  ctx.fillStyle = d.color;
  rrect(ctx, Math.min(cx, topX) - torsoW / 2, shoulderY, torsoW, hipY - shoulderY + 10, 10);
  // Belt and chest trim.
  ctx.fillStyle = d.trim;
  ctx.fillRect(Math.min(cx, topX) - torsoW / 2, hipY - 12, torsoW, 5);
  if (!slim) {
    // Kofi's shoulder pads: the broad silhouette.
    ctx.fillStyle = d.dark;
    ctx.beginPath();
    ctx.arc(topX - dir * 4, shoulderY + 8, 15, 0, TAU);
    ctx.arc(topX + dir * 16, shoulderY + 8, 15, 0, TAU);
    ctx.fill();
  }

  // Arms by pose.
  const gx = topX + dir * 10;
  const gy = shoulderY + 10;
  if (f.pose === POSE.ATTACK && f.moveName === 'jab') {
    limb(ctx, gx, gy, gx + dir * 58, gy - 6, 11, skin);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(gx + dir * 62, gy - 6, 9, 0, TAU);
    ctx.fill();
    limb(ctx, topX - dir * 8, gy, topX - dir * 16, gy + 22, 11, skin);
  } else if (f.pose === POSE.ATTACK && f.moveName === 'heavy') {
    limb(ctx, gx, gy, gx + dir * 30, gy - 52, 12, skin);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(gx + dir * 32, gy - 56, 10, 0, TAU);
    ctx.fill();
    limb(ctx, topX - dir * 8, gy, gx + dir * 18, gy - 40, 11, skin);
  } else if (f.pose === POSE.BLOCK) {
    limb(ctx, gx, gy, gx + dir * 26, gy - 8, 11, skin);
    limb(ctx, topX - dir * 8, gy, gx + dir * 26, gy + 12, 11, skin);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    rrect(ctx, gx + dir * 18 - 6, gy - 18, 12, 40, 6);
  } else if (f.pose === POSE.HIT) {
    limb(ctx, gx, gy, gx - dir * 22, gy - 18, 11, skin);
    limb(ctx, topX - dir * 8, gy, topX - dir * 26, gy + 8, 11, skin);
  } else if (f.pose === POSE.DASH) {
    limb(ctx, gx, gy, gx + dir * 30, gy + 6, 11, skin);
    limb(ctx, topX - dir * 8, gy, topX - dir * 24, gy + 10, 11, skin);
  } else {
    // Guard: fists up in front of the chin.
    limb(ctx, gx, gy, gx + dir * 22, gy - 16, 11, skin);
    limb(ctx, topX - dir * 8, gy, topX + dir * 14, gy - 10, 11, skin);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(gx + dir * 24, gy - 18, 8, 0, TAU);
    ctx.arc(topX + dir * 16, gy - 12, 8, 0, TAU);
    ctx.fill();
  }

  drawHead(ctx, topX, headY, dir, d, skin, time);
  ctx.restore();
}

function drawHead(ctx, x, y, dir, d, skin, time) {
  // Head, headband, and the hair that tells the fighters apart.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(x, y, 16, 0, TAU);
  ctx.fill();
  ctx.fillStyle = d.color;
  ctx.fillRect(x - 16, y - 12, 32, 6);
  if (d.id === 'zara') {
    // Ponytail sweeping back.
    ctx.strokeStyle = '#2a1a12';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - dir * 12, y - 8);
    ctx.quadraticCurveTo(x - dir * 34, y - 6, x - dir * 40, y + 18);
    ctx.stroke();
  } else {
    // Kofi's close crop and top knot.
    ctx.fillStyle = '#1c1210';
    ctx.beginPath();
    ctx.arc(x, y - 10, 12, Math.PI, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y - 22, 5, 0, TAU);
    ctx.fill();
  }
  // Eye.
  ctx.fillStyle = '#14101c';
  ctx.beginPath();
  ctx.arc(x + dir * 7, y - 2, 2.5, 0, TAU);
  ctx.fill();
}

/** One hit spark: a starburst plus embers, fading over its life. */
function drawSparks(ctx, sparks) {
  for (const s of sparks) {
    const life = s.life / s.maxLife;
    ctx.globalAlpha = Math.max(0, life);
    if (s.kind === 'star') {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + s.seed;
        const r = 26 * life + 6;
        ctx.beginPath();
        ctx.moveTo(s.x + Math.cos(a) * 4, s.y + Math.sin(a) * 4);
        ctx.lineTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r);
        ctx.stroke();
      }
      ctx.fillStyle = PALETTE.sparkHot;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 7 * life + 2, 0, TAU);
      ctx.fill();
    } else {
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 3.5 * life + 1, 0, TAU);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawHealthBar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  rrect(ctx, x - 3, y - 3, w + 6, h + 6, 6);
  ctx.fillStyle = '#3d1420';
  ctx.fillRect(x, y, w, h);
  const filled = Math.max(0, Math.min(1, frac)) * w;
  ctx.fillStyle = color;
  if (flip) {
    ctx.fillRect(x + w - filled, y, filled, h);
  } else {
    ctx.fillRect(x, y, filled, h);
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fillRect(x, y, w, 4);
}

function drawPips(ctx, x, y, wins, color) {
  for (let i = 0; i < ROUNDS_TO_WIN; i++) {
    ctx.beginPath();
    ctx.arc(x + i * 26, y, 9, 0, TAU);
    if (i < wins) {
      ctx.fillStyle = color;
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(245, 234, 214, 0.6)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

function drawHud(ctx, match) {
  const [a, b] = match.fighters;
  ctx.fillStyle = PALETTE.hudBack;
  ctx.fillRect(0, 0, FIELD.width, 84);
  ctx.fillStyle = 'rgba(255, 210, 63, 0.25)';
  ctx.fillRect(0, 84, FIELD.width, 2);

  // Names and health.
  ctx.font = `bold 26px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = a.def.color;
  ctx.fillText(a.def.name, 40, 34);
  ctx.textAlign = 'right';
  ctx.fillStyle = b.def.color;
  ctx.fillText(b.def.name, 1240, 34);
  drawHealthBar(ctx, 40, 44, 480, 22, a.health / 100, a.def.color, false);
  drawHealthBar(ctx, 760, 44, 480, 22, b.health / 100, b.def.color, true);
  drawPips(ctx, 40, 76, match.wins[0], a.def.color);
  drawPips(ctx, 1214, 76, match.wins[1], b.def.color);

  // Timer in the middle.
  ctx.fillStyle = PALETTE.hudBack;
  ctx.beginPath();
  ctx.arc(640, 36, 30, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = PALETTE.timerRing;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.font = `bold 30px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = match.timer <= 10 ? '#ff5a4e' : PALETTE.hudText;
  ctx.fillText(String(Math.max(0, Math.ceil(match.timer))), 640, 47);
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`ROUND ${match.round}`, 640, 80);
}

function drawBanner(ctx, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `900 92px ${FONT}`;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.fillText(text, 640, 330);
  ctx.shadowBlur = 0;
  if (sub) {
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillStyle = PALETTE.hudText;
    ctx.fillText(sub, 640, 382);
  }
  ctx.restore();
}

function drawButton(ctx, button, hover) {
  ctx.fillStyle = hover ? '#ffd23f' : '#e8b62a';
  rrect(ctx, button.x, button.y, button.w, button.h, 12);
  ctx.strokeStyle = '#7a5b00';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.font = `900 30px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#241c18';
  ctx.fillText(button.label, button.x + button.w / 2, button.y + 42);
}

function drawControls(ctx) {
  ctx.textAlign = 'center';
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillStyle = PALETTE.hudText;
  ctx.fillText('PLAYER 1  A D move   W jump   S block   F jab   G kick   H heavy   E dash', 640, 470);
  ctx.fillText('PLAYER 2  Arrows move and jump   Down block   , jab   . kick   / heavy   Right Shift dash', 640, 500);
  ctx.font = `20px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('First to 2 rounds takes the match. Click START or press Enter.', 640, 536);
}

/** The whole frame: stage, fighters, sparks, HUD, and the screen overlay. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function draw(state, time) {
    const match = state.match;
    ctx.save();
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }
    drawStage(ctx, time);
    for (const f of match.fighters) drawFighter(ctx, f, time);
    drawSparks(ctx, state.sparks);
    ctx.restore();

    drawHud(ctx, match);

    if (match.screen === 'title') {
      ctx.fillStyle = 'rgba(20, 16, 28, 0.38)';
      ctx.fillRect(0, 84, FIELD.width, FIELD.height - 84);
      ctx.textAlign = 'center';
      ctx.font = `900 84px ${FONT}`;
      ctx.fillStyle = PALETTE.accent;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
      ctx.shadowBlur = 20;
      ctx.fillText('ROOFTOP RUMBLE', 640, 240);
      ctx.shadowBlur = 0;
      ctx.font = `bold 30px ${FONT}`;
      ctx.fillStyle = PALETTE.hudText;
      ctx.fillText('A two-player fighting game on one screen', 640, 292);
      ctx.font = `bold 24px ${FONT}`;
      ctx.fillStyle = match.fighters[0].def.color;
      ctx.fillText('ZARA, THE SWIFT', match.fighters[0].x, 350);
      ctx.fillStyle = match.fighters[1].def.color;
      ctx.fillText('KOFI, THE WALL', match.fighters[1].x, 350);
      ctx.font = `20px ${FONT}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText('Fast hands up close, against long reach and heavy hits.', 640, 388);
      drawControls(ctx);
      drawButton(ctx, BUTTONS.start, state.hoverStart);
    } else if (match.screen === 'intro') {
      drawBanner(ctx, `ROUND ${match.round}`, 'Get ready', PALETTE.hudText);
    } else if (match.screen === 'fight' && match.screenFrames < 30) {
      drawBanner(ctx, 'FIGHT!', null, PALETTE.accent);
    } else if (match.screen === 'roundEnd') {
      const winner = match.fighters[match.roundWinner];
      drawBanner(ctx, match.roundEndLabel, `${winner.def.name} takes round ${match.round}`, winner.def.color);
    } else if (match.screen === 'matchEnd') {
      const winner = match.fighters[match.matchWinner];
      ctx.fillStyle = 'rgba(20, 16, 28, 0.45)';
      ctx.fillRect(0, 84, FIELD.width, FIELD.height - 84);
      drawBanner(ctx, `${winner.def.name} WINS`, 'the match, 2 rounds to ' + match.wins[1 - match.matchWinner], winner.def.color);
      ctx.textAlign = 'center';
      ctx.font = `bold 24px ${FONT}`;
      ctx.fillStyle = PALETTE.hudText;
      ctx.fillText('Press R or click REMATCH to fight again.', 640, 420);
      drawButton(ctx, BUTTONS.rematch, state.hoverRematch);
    } else if (match.screen === 'paused') {
      ctx.fillStyle = 'rgba(20, 16, 28, 0.6)';
      ctx.fillRect(0, 84, FIELD.width, FIELD.height - 84);
      drawBanner(ctx, 'PAUSED', 'Press P to resume', PALETTE.hudText);
    }
  }

  return { draw };
}
