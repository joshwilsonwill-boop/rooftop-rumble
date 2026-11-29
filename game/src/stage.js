// The stage: an original rooftop arena at dusk, drawn procedurally every
// frame. A gradient sky, a low sun, two layers of city skyline with lit
// windows, a water tower, string lights, and the rooftop floor the fighters
// stand on. Nothing here is an image; every shape is canvas geometry.
import { FIELD, FLOOR_Y, PALETTE } from './config.js';

/** The far skyline's buildings: x, width, height, lit windows. */
const FAR_BUILDINGS = [
  { x: 0, w: 90, h: 150, lit: 6 },
  { x: 100, w: 70, h: 210, lit: 8 },
  { x: 180, w: 120, h: 170, lit: 5 },
  { x: 310, w: 80, h: 240, lit: 9 },
  { x: 400, w: 110, h: 180, lit: 4 },
  { x: 520, w: 90, h: 260, lit: 10 },
  { x: 620, w: 130, h: 190, lit: 6 },
  { x: 760, w: 80, h: 230, lit: 7 },
  { x: 850, w: 120, h: 160, lit: 5 },
  { x: 980, w: 90, h: 250, lit: 9 },
  { x: 1080, w: 110, h: 185, lit: 6 },
  { x: 1200, w: 80, h: 220, lit: 7 },
];

/** The near skyline's buildings, taller and darker. */
const NEAR_BUILDINGS = [
  { x: -20, w: 150, h: 120, lit: 3 },
  { x: 150, w: 110, h: 90, lit: 2 },
  { x: 300, w: 170, h: 140, lit: 4 },
  { x: 520, w: 130, h: 100, lit: 3 },
  { x: 700, w: 160, h: 150, lit: 4 },
  { x: 900, w: 120, h: 95, lit: 2 },
  { x: 1050, w: 160, h: 130, lit: 3 },
  { x: 1230, w: 90, h: 110, lit: 2 },
];

function drawSkyline(ctx, buildings, baseY, color, windowColor) {
  ctx.fillStyle = color;
  for (const b of buildings) {
    ctx.fillRect(b.x, baseY - b.h, b.w, b.h);
    ctx.fillStyle = windowColor;
    for (let i = 0; i < b.lit; i++) {
      const wx = b.x + 12 + ((i * 37) % Math.max(20, b.w - 24));
      const wy = baseY - b.h + 14 + ((i * 53) % Math.max(20, b.h - 30));
      ctx.fillRect(wx, wy, 7, 9);
    }
    ctx.fillStyle = color;
  }
}

function drawWaterTower(ctx, x, baseY) {
  ctx.strokeStyle = PALETTE.nearCity;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x - 26, baseY);
  ctx.lineTo(x - 16, baseY - 86);
  ctx.moveTo(x + 26, baseY);
  ctx.lineTo(x + 16, baseY - 86);
  ctx.stroke();
  ctx.fillStyle = PALETTE.nearCity;
  ctx.beginPath();
  ctx.ellipse(x, baseY - 104, 34, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 34, baseY - 104, 68, 10);
  ctx.beginPath();
  ctx.moveTo(x - 34, baseY - 104);
  ctx.lineTo(x, baseY - 132);
  ctx.lineTo(x + 34, baseY - 104);
  ctx.closePath();
  ctx.fill();
}

/** String lights swaying almost still, strung across the roof. */
function drawStringLights(ctx, time) {
  ctx.strokeStyle = '#241c18';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(60, 300);
  ctx.quadraticCurveTo(640, 356, 1220, 300);
  ctx.stroke();
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const x = 60 + t * 1160;
    const y = 300 + Math.sin(t * Math.PI) * 52 + Math.sin(time * 0.8 + i) * 1.5;
    ctx.fillStyle = PALETTE.stringLight;
    ctx.beginPath();
    ctx.arc(x, y + 8, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 215, 106, 0.25)';
    ctx.beginPath();
    ctx.arc(x, y + 8, 9, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawStage(ctx, time) {
  const { width, height } = FIELD;
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, FLOOR_Y + 4);
  // Low sun and its glow.
  const glow = ctx.createRadialGradient(960, 300, 10, 960, 300, 190);
  glow.addColorStop(0, 'rgba(255, 122, 60, 0.55)');
  glow.addColorStop(1, 'rgba(255, 122, 60, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(760, 100, 400, 400);
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(960, 300, 46, 0, Math.PI * 2);
  ctx.fill();
  // City behind the roof.
  drawSkyline(ctx, FAR_BUILDINGS, FLOOR_Y, PALETTE.farCity, 'rgba(255, 190, 90, 0.55)');
  drawSkyline(ctx, NEAR_BUILDINGS, FLOOR_Y, PALETTE.nearCity, 'rgba(255, 190, 90, 0.35)');
  drawWaterTower(ctx, 1120, FLOOR_Y);
  drawStringLights(ctx, time);
  // The rooftop floor.
  ctx.fillStyle = PALETTE.roof;
  ctx.fillRect(0, FLOOR_Y, width, height - FLOOR_Y);
  ctx.fillStyle = PALETTE.roofEdge;
  ctx.fillRect(0, FLOOR_Y, width, 8);
  ctx.strokeStyle = PALETTE.floorLine;
  ctx.lineWidth = 2;
  for (let x = 40; x < width; x += 120) {
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y + 8);
    ctx.lineTo(x - 24, height);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, FLOOR_Y + 62);
  ctx.lineTo(width, FLOOR_Y + 62);
  ctx.stroke();
  // A painted ring in the middle of the roof, the fighters' ground.
  ctx.strokeStyle = 'rgba(255, 210, 63, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(640, FLOOR_Y + 66, 430, 26, 0, 0, Math.PI * 2);
  ctx.stroke();
}
