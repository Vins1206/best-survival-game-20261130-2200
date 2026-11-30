// Emberfall — everything the player sees: world, lantern light, weather and HUD.
// One clear job: draw the current state onto the canvas, nothing else.

import {
  VIEW_W,
  VIEW_H,
  WORLD_W,
  WORLD_H,
  DAY_SECONDS,
  CYCLE_SECONDS,
  WIN_DAY,
  CAMPFIRE_LIGHT_RADIUS,
  LANTERN_LIGHT_RADIUS,
  RECIPES,
} from './config.js';

const lightCanvas = document.createElement('canvas');
lightCanvas.width = VIEW_W;
lightCanvas.height = VIEW_H;
const lightCtx = lightCanvas.getContext('2d');

export function daylightFactor(cycleTime) {
  if (cycleTime < 64) return 1;
  if (cycleTime < 82) return 1 - (cycleTime - 64) / 18;
  if (cycleTime < 112) return 0;
  if (cycleTime < 120) return (cycleTime - 112) / 8;
  return 1;
}

export function timeLabel(cycleTime) {
  if (cycleTime < 8) return 'Dawn';
  if (cycleTime < 64) return 'Day';
  if (cycleTime < 82) return 'Dusk';
  if (cycleTime < 112) return 'Night';
  return 'Dawn';
}

export function isNight(cycleTime) {
  return cycleTime >= DAY_SECONDS && cycleTime < CYCLE_SECONDS - 8;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawGround(ctx, cam, state) {
  const day = daylightFactor(state.cycleTime);
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  if (day > 0.6) {
    g.addColorStop(0, '#6f9a52');
    g.addColorStop(1, '#557f43');
  } else if (day > 0.25) {
    g.addColorStop(0, '#7d7a52');
    g.addColorStop(1, '#5d6b45');
  } else {
    g.addColorStop(0, '#33473c');
    g.addColorStop(1, '#24382e');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let i = 0; i < 26; i++) {
    const px = ((i * 397) % WORLD_W) - cam.x;
    const py = ((i * 211) % WORLD_H) - cam.y;
    ctx.beginPath();
    ctx.ellipse(px, py, 120, 46, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  const pond = state.world.pond;
  ctx.fillStyle = day > 0.5 ? '#4d7ea8' : '#2c4a63';
  ctx.beginPath();
  ctx.ellipse(pond.x - cam.x, pond.y - cam.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(pond.x - cam.x, pond.y - cam.y, pond.rx - 14, pond.ry - 10, 0, 0.3, 2.2);
  ctx.stroke();

  const c = state.world.clearing;
  ctx.fillStyle = '#8a6b46';
  ctx.beginPath();
  ctx.ellipse(c.x - cam.x, c.y - cam.y, c.r, c.r * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath();
  ctx.ellipse(c.x - cam.x, c.y - cam.y, c.r * 0.7, c.r * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();

  for (const t of state.world.grassTufts) {
    const x = t.x - cam.x;
    const y = t.y - cam.y;
    if (x < -10 || x > VIEW_W + 10 || y < -10 || y > VIEW_H + 10) continue;
    ctx.strokeStyle = ['#4c7a3a', '#67994b', '#3f6b34'][t.tone];
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 3 * t.s, y - 8 * t.s);
    ctx.moveTo(x + 2, y);
    ctx.lineTo(x + 3 * t.s, y - 9 * t.s);
    ctx.stroke();
  }
  for (const f of state.world.flowers) {
    const x = f.x - cam.x;
    const y = f.y - cam.y;
    if (x < -6 || x > VIEW_W + 6 || y < -6 || y > VIEW_H + 6) continue;
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTree(ctx, node, cam, time) {
  const x = node.x - cam.x;
  const y = node.y - cam.y;
  const s = node.size;
  const sway = Math.sin(time * 0.9 + node.sway) * 2;
  if (node.hits <= 0) {
    ctx.fillStyle = '#6b4a2b';
    ctx.beginPath();
    ctx.ellipse(x, y, 14 * s, 7 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a97e4f';
    ctx.beginPath();
    ctx.ellipse(x, y - 2, 10 * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(x - 5 * s, y - 14 * s, 10 * s, 16 * s);
  const layers = [
    { w: 62, h: 52, y: -22 },
    { w: 50, h: 46, y: -52 },
    { w: 36, h: 40, y: -78 },
  ];
  for (const layer of layers) {
    ctx.fillStyle = '#2e5d33';
    ctx.beginPath();
    ctx.moveTo(x + sway - (layer.w * s) / 2, y + layer.y * s);
    ctx.lineTo(x + sway, y + (layer.y - layer.h) * s);
    ctx.lineTo(x + sway + (layer.w * s) / 2, y + layer.y * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.moveTo(x + sway - (layer.w * s) / 2, y + layer.y * s);
    ctx.lineTo(x + sway, y + (layer.y - layer.h) * s);
    ctx.lineTo(x + sway, y + layer.y * s);
    ctx.closePath();
    ctx.fill();
  }
  if (node.hits < node.maxHits) {
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${node.hits}/${node.maxHits}`, x, y - 108 * s);
  }
}

function drawRock(ctx, node, cam) {
  const x = node.x - cam.x;
  const y = node.y - cam.y;
  const s = node.size;
  if (node.hits <= 0) {
    ctx.fillStyle = '#7a7a82';
    ctx.beginPath();
    ctx.ellipse(x, y, 16 * s, 7 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.fillStyle = '#8d8d94';
  ctx.beginPath();
  ctx.moveTo(x - 22 * s, y + 6 * s);
  ctx.lineTo(x - 12 * s, y - 16 * s);
  ctx.lineTo(x + 10 * s, y - 18 * s);
  ctx.lineTo(x + 22 * s, y + 4 * s);
  ctx.lineTo(x + 8 * s, y + 10 * s);
  ctx.lineTo(x - 12 * s, y + 10 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a9a9b2';
  ctx.beginPath();
  ctx.moveTo(x - 12 * s, y - 16 * s);
  ctx.lineTo(x + 10 * s, y - 18 * s);
  ctx.lineTo(x + 2 * s, y - 2 * s);
  ctx.lineTo(x - 8 * s, y - 2 * s);
  ctx.closePath();
  ctx.fill();
  if (node.hits < node.maxHits) {
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${node.hits}/${node.maxHits}`, x, y - 26 * s);
  }
}

function drawBush(ctx, node, cam, time) {
  const x = node.x - cam.x;
  const y = node.y - cam.y;
  const s = node.size;
  const sway = Math.sin(time * 1.3 + node.sway) * 1.5;
  if (node.hits <= 0) {
    ctx.fillStyle = '#3f6b34';
    ctx.beginPath();
    ctx.ellipse(x, y, 20 * s, 9 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.fillStyle = '#3f6b34';
  ctx.beginPath();
  ctx.arc(x - 12 * s + sway, y - 4 * s, 13 * s, 0, Math.PI * 2);
  ctx.arc(x + 10 * s + sway, y - 6 * s, 14 * s, 0, Math.PI * 2);
  ctx.arc(x + sway, y - 14 * s, 15 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c94f6d';
  const berries = [[-12, -10], [4, -18], [14, -6], [-2, -4], [10, -14]];
  for (const [bx, by] of berries) {
    ctx.beginPath();
    ctx.arc(x + bx * s + sway, y + by * s, 3.4 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCampfire(ctx, s, cam, time) {
  const x = s.x - cam.x;
  const y = s.y - cam.y;
  ctx.fillStyle = '#7a7a82';
  const stones = [[-20, 4], [-8, 10], [6, 11], [18, 4], [22, -4], [-22, -4]];
  for (const [sx, sy] of stones) {
    ctx.beginPath();
    ctx.arc(x + sx, y + sy, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#6b4a2b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - 14, y + 4);
  ctx.lineTo(x + 14, y - 2);
  ctx.moveTo(x + 14, y + 4);
  ctx.lineTo(x - 14, y - 2);
  ctx.stroke();
  const flick = Math.sin(time * 9 + s.flame) * 3 + Math.sin(time * 17) * 2;
  ctx.fillStyle = '#e5481e';
  ctx.beginPath();
  ctx.moveTo(x - 13, y + 2);
  ctx.quadraticCurveTo(x - 8, y - 26 + flick, x, y - 34 + flick);
  ctx.quadraticCurveTo(x + 9, y - 24 + flick, x + 13, y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff8c2e';
  ctx.beginPath();
  ctx.moveTo(x - 8, y + 2);
  ctx.quadraticCurveTo(x - 4, y - 18 + flick, x, y - 24 + flick);
  ctx.quadraticCurveTo(x + 5, y - 16 + flick, x + 8, y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.ellipse(x, y - 4, 4.5, 8 + flick * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPalisade(ctx, s, cam) {
  const x = s.x - cam.x;
  const y = s.y - cam.y;
  for (let i = -2; i <= 2; i++) {
    const lx = x + i * 15;
    ctx.fillStyle = i % 2 === 0 ? '#7a5230' : '#8a5f38';
    ctx.beginPath();
    ctx.moveTo(lx - 7, y + 10);
    ctx.lineTo(lx - 7, y - 16);
    ctx.lineTo(lx, y - 24);
    ctx.lineTo(lx + 7, y - 16);
    ctx.lineTo(lx + 7, y + 10);
    ctx.closePath();
    ctx.fill();
  }
}

function drawPyre(ctx, s, cam, time, cycleTime) {
  const x = s.x - cam.x;
  const y = s.y - cam.y;
  ctx.fillStyle = '#6b4a2b';
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.translate(x, y - 6);
    ctx.rotate((i - 2) * 0.35);
    ctx.fillRect(-4, -26, 8, 52);
    ctx.restore();
  }
  if (s.lit) {
    const flick = Math.sin(time * 10 + s.flame) * 5;
    ctx.fillStyle = '#ff8c2e';
    ctx.beginPath();
    ctx.moveTo(x - 20, y - 20);
    ctx.quadraticCurveTo(x, y - 70 + flick, x + 20, y - 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.ellipse(x, y - 30, 9, 18 + flick * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('THE SIGNAL BURNS', x, y - 78);
  } else {
    const dawn = cycleTime < 8 || cycleTime > CYCLE_SECONDS - 8;
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(dawn ? 'E — Light the Pyre' : 'Signal Pyre — light at dawn', x, y - 52);
  }
}

function drawPlayer(ctx, player, cam, time) {
  const x = player.x - cam.x;
  const y = player.y - cam.y;
  const bob = player.moving ? Math.sin(player.walkPhase) * 2 : Math.sin(time * 2) * 1;
  ctx.save();
  ctx.translate(x, y + bob * 0.4);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 15, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  const legSwing = player.moving ? Math.sin(player.walkPhase) * 5 : 0;
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-4, 4);
  ctx.lineTo(-4 + legSwing, 14);
  ctx.moveTo(4, 4);
  ctx.lineTo(4 - legSwing, 14);
  ctx.stroke();
  ctx.fillStyle = '#d97b2f';
  ctx.beginPath();
  ctx.moveTo(-11, 12);
  ctx.quadraticCurveTo(-14, -8, 0, -10);
  ctx.quadraticCurveTo(14, -8, 11, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b85c1e';
  ctx.beginPath();
  ctx.arc(0, -12, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a3f14';
  ctx.beginPath();
  ctx.arc(0, -12, 10, Math.PI * 0.15, Math.PI * 0.85);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(0, -13, 3.2, 0, Math.PI * 2);
  ctx.fill();
  const lx = Math.cos(player.angle) * 20;
  const ly = Math.sin(player.angle) * 20;
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(lx, ly - 4, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5f38';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.lineTo(lx, ly - 4);
  ctx.stroke();
  if (player.swingTimer > 0) {
    const p = 1 - player.swingTimer / 0.42;
    const a0 = player.swingAngle - 1.1;
    const a1 = player.swingAngle + 1.1;
    const a = a0 + (a1 - a0) * p;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 52, a - 0.5, a + 0.5);
    ctx.stroke();
    ctx.strokeStyle = '#c9c9cf';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18 - 4);
    ctx.lineTo(Math.cos(a) * 46, Math.sin(a) * 46 - 4);
    ctx.stroke();
  }
  if (player.hurtTimer > 0) {
    ctx.fillStyle = 'rgba(255,60,40,0.35)';
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWolf(ctx, wolf, cam, time) {
  const x = wolf.x - cam.x;
  const y = wolf.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  const dir = Math.cos(wolf.angle) >= 0 ? 1 : -1;
  ctx.scale(dir, 1);
  ctx.fillStyle = wolf.flash > 0 ? '#8a5a6a' : '#3a3348';
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(14, -6);
  ctx.lineTo(26, -12);
  ctx.lineTo(24, 2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(16, -9);
  ctx.lineTo(20, -18);
  ctx.lineTo(23, -8);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(8, -9);
  ctx.lineTo(11, -18);
  ctx.lineTo(14, -8);
  ctx.closePath();
  ctx.fill();
  const wag = Math.sin(time * 6 + wolf.howlTimer) * 6;
  ctx.strokeStyle = wolf.flash > 0 ? '#8a5a6a' : '#3a3348';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-18, -2);
  ctx.quadraticCurveTo(-28, -8 + wag, -30, -14 + wag);
  ctx.stroke();
  ctx.strokeStyle = '#2c2536';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-10, 8);
  ctx.lineTo(-12, 13);
  ctx.moveTo(10, 8);
  ctx.lineTo(12, 13);
  ctx.stroke();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(20, -7, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(20, -7, 1.1, 0, Math.PI * 2);
  ctx.fill();
  if (wolf.health < wolf.maxHealth) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(-16, -26, 32, 5);
    ctx.fillStyle = '#e5481e';
    ctx.fillRect(-16, -26, 32 * (wolf.health / wolf.maxHealth), 5);
  }
  ctx.restore();
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GLOAMWOLF', x, y - 32);
}

function drawPickup(ctx, p, cam, time) {
  const x = p.x - cam.x;
  const y = p.y - cam.y + Math.sin(time * 3 + p.bob) * 3;
  if (p.kind === 'wood') {
    ctx.fillStyle = '#8a5f38';
    ctx.fillRect(x - 9, y - 3, 18, 6);
    ctx.fillStyle = '#a97e4f';
    ctx.fillRect(x - 9, y - 3, 4, 6);
  } else if (p.kind === 'stone') {
    ctx.fillStyle = '#a9a9b2';
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'berry') {
    ctx.fillStyle = '#c94f6d';
    ctx.beginPath();
    ctx.arc(x - 4, y, 4, 0, Math.PI * 2);
    ctx.arc(x + 4, y - 2, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'meal') {
    ctx.fillStyle = '#e8b34a';
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, 11, 0, Math.PI * 2);
  ctx.stroke();
}

function applyNightLighting(ctx, state, cam) {
  const day = daylightFactor(state.cycleTime);
  if (day > 0.97) return;
  const darkness = 1 - day;
  lightCtx.clearRect(0, 0, VIEW_W, VIEW_H);
  lightCtx.globalCompositeOperation = 'source-over';
  lightCtx.fillStyle = `rgba(8, 14, 42, ${0.62 * darkness})`;
  lightCtx.fillRect(0, 0, VIEW_W, VIEW_H);
  lightCtx.globalCompositeOperation = 'destination-out';
  function hole(wx, wy, radius, strength) {
    const x = wx - cam.x;
    const y = wy - cam.y;
    const g = lightCtx.createRadialGradient(x, y, 8, x, y, radius);
    g.addColorStop(0, `rgba(255,255,255,${strength})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    lightCtx.fillStyle = g;
    lightCtx.beginPath();
    lightCtx.arc(x, y, radius, 0, Math.PI * 2);
    lightCtx.fill();
  }
  hole(state.player.x, state.player.y, LANTERN_LIGHT_RADIUS, 0.95);
  for (const s of state.world.structures) {
    if (!s.lit) continue;
    const r = s.kind === 'pyre' ? 320 : CAMPFIRE_LIGHT_RADIUS;
    hole(s.x, s.y, r, 0.95);
  }
  for (let i = 0; i < state.player.torches; i++) {
    hole(state.player.x, state.player.y, 90 + i * 10, 0.4);
  }
  ctx.drawImage(lightCanvas, 0, 0);
  if (darkness > 0.4) {
    ctx.fillStyle = `rgba(255, 190, 90, ${0.05 * darkness})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

function drawWeather(ctx, state, time) {
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(180,200,230,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const x = ((i * 137 + time * 420) % (VIEW_W + 40)) - 20;
      const y = ((i * 89 + time * 620) % (VIEW_H + 40)) - 20;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 16);
    }
    ctx.stroke();
  } else if (state.weather === 'fog') {
    for (let i = 0; i < 7; i++) {
      const x = ((i * 311 + time * 12) % (VIEW_W + 400)) - 200;
      const y = 80 + i * 90;
      const g = ctx.createRadialGradient(x, y, 10, x, y, 220);
      g.addColorStop(0, 'rgba(220,228,235,0.14)');
      g.addColorStop(1, 'rgba(220,228,235,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 220, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (isNight(state.cycleTime)) {
    ctx.fillStyle = 'rgba(255, 230, 140, 0.9)';
    for (let i = 0; i < 26; i++) {
      const x = ((i * 173 + Math.sin(time * 0.7 + i) * 30) % VIEW_W + VIEW_W) % VIEW_W;
      const y = ((i * 97 + Math.cos(time * 0.5 + i * 2) * 24) % VIEW_H + VIEW_H) % VIEW_H;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 1.5 + i));
      ctx.globalAlpha = tw * 0.8;
      ctx.beginPath();
      ctx.arc(x, y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  for (const s of state.world.structures) {
    if (!s.lit) continue;
    const x = s.x - state.camera.x;
    const y = s.y - state.camera.y - 20;
    for (let i = 0; i < 5; i++) {
      const px = x + Math.sin(time * 2 + i * 1.7) * 12 - 6;
      const py = y - ((time * 34 + i * 23) % 60);
      ctx.fillStyle = `rgba(255, ${140 + i * 10}, 60, ${0.7 - ((time * 34 + i * 23) % 60) / 90})`;
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBar(ctx, x, y, w, h, ratio, fill, label, text) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 6);
  ctx.fill();
  ctx.fillStyle = '#2b2118';
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = fill;
  if (ratio > 0) {
    roundRect(ctx, x, y, w * Math.max(0, Math.min(1, ratio)), h, 5);
    ctx.fill();
  }
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h - 5);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w - 6, y + h - 5);
}

function drawHud(ctx, state) {
  const p = state.player;
  ctx.fillStyle = 'rgba(20,16,10,0.55)';
  roundRect(ctx, 14, 12, 300, 96, 10);
  ctx.fill();
  drawBar(ctx, 26, 24, 276, 20, p.health / p.maxHealth, p.health > 30 ? '#5da85a' : '#d94f3d', '♥ HEALTH', `${Math.ceil(p.health)}`);
  drawBar(ctx, 26, 52, 276, 20, p.hunger / p.maxHunger, p.hunger > 30 ? '#e8a13c' : '#d94f3d', '◆ HUNGER', `${Math.ceil(p.hunger)}`);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Wren the Lantern-Keeper  •  Torches: ${p.torches}`, 26, 98);

  const dialX = VIEW_W / 2;
  ctx.fillStyle = 'rgba(20,16,10,0.55)';
  roundRect(ctx, dialX - 150, 12, 300, 54, 10);
  ctx.fill();
  const progress = state.cycleTime / CYCLE_SECONDS;
  ctx.fillStyle = '#2b2118';
  roundRect(ctx, dialX - 132, 30, 264, 10, 5);
  ctx.fill();
  ctx.fillStyle = isNight(state.cycleTime) ? '#7d8fd4' : '#f2c14e';
  roundRect(ctx, dialX - 132, 30, 264 * progress, 10, 5);
  ctx.fill();
  const icon = isNight(state.cycleTime) ? '☾' : '☀';
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${icon}  Day ${state.day} — ${timeLabel(state.cycleTime)}`, dialX, 58);
  if (state.day >= 4) {
    ctx.fillStyle = '#ffd76a';
    ctx.fillText('Light the Signal Pyre to win!', dialX, 76);
  }

  const inv = state.inv;
  const slots = [
    { key: 'Wood', value: inv.wood, letter: 'W', color: '#a97e4f' },
    { key: 'Stone', value: inv.stone, letter: 'S', color: '#a9a9b2' },
    { key: 'Berry', value: inv.berry, letter: 'B', color: '#c94f6d' },
    { key: 'Meal', value: inv.meal, letter: 'M', color: '#e8b34a' },
  ];
  ctx.fillStyle = 'rgba(20,16,10,0.55)';
  roundRect(ctx, VIEW_W - 268, 12, 254, 96, 10);
  ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('INVENTORY', VIEW_W - 254, 30);
  slots.forEach((slot, i) => {
    const x = VIEW_W - 254 + i * 62;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    roundRect(ctx, x, 38, 54, 56, 8);
    ctx.fill();
    ctx.fillStyle = slot.color;
    ctx.beginPath();
    ctx.arc(x + 27, 56, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(slot.letter, x + 27, 60);
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`${slot.value}`, x + 27, 82);
    ctx.font = '10px sans-serif';
    ctx.fillStyle = '#d8c9a8';
    ctx.fillText(slot.key, x + 27, 92);
  });

  const recipes = Object.values(RECIPES);
  ctx.fillStyle = 'rgba(20,16,10,0.55)';
  roundRect(ctx, 14, VIEW_H - 64, VIEW_W - 28, 50, 10);
  ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  let rx = 28;
  for (const r of recipes) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(r.hint, rx, VIEW_H - 32);
    rx += ctx.measureText(r.hint).width + 26;
  }
  ctx.fillStyle = '#d8c9a8';
  ctx.font = '11px sans-serif';
  ctx.fillText('WASD move  •  Mouse aim + Click swing / chop  •  E gather  •  F eat berry  •  G eat meal  •  P pause  •  M mute', 28, VIEW_H - 20);

  if (state.prompt) {
    ctx.fillStyle = 'rgba(20,16,10,0.7)';
    const w = ctx.measureText(state.prompt).width + 28;
    roundRect(ctx, VIEW_W / 2 - w / 2, VIEW_H - 122, w, 32, 8);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.prompt, VIEW_W / 2, VIEW_H - 101);
  }

  if (state.message && state.messageTimer > 0) {
    ctx.fillStyle = 'rgba(20,16,10,0.75)';
    const w = ctx.measureText(state.message).width + 28;
    roundRect(ctx, VIEW_W / 2 - w / 2, 84, w, 32, 8);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.message, VIEW_W / 2, 105);
  }

  const objective = state.day >= WIN_DAY
    ? 'Final day — build the Signal Pyre (5) and light it (E)'
    : isNight(state.cycleTime)
      ? `Night ${state.day} — stay in the firelight, wolves are hunting`
      : `Day ${state.day} — gather wood, stone and berries before dark`;
  ctx.fillStyle = 'rgba(20,16,10,0.55)';
  const ow = ctx.measureText(objective).width + 28;
  roundRect(ctx, 14, VIEW_H - 108, ow, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`★ ${objective}`, 28, VIEW_H - 89);

  for (const wolf of state.wolves) {
    if (wolf.dead) continue;
    const sx = wolf.x - state.camera.x;
    const sy = wolf.y - state.camera.y;
    if (sx > -20 && sx < VIEW_W + 20 && sy > -20 && sy < VIEW_H + 20) continue;
    const cx = Math.max(24, Math.min(VIEW_W - 24, sx));
    const cy = Math.max(24, Math.min(VIEW_H - 24, sy));
    const ang = Math.atan2(sy - cy, sx - cx);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = '#e5481e';
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-8, -9);
    ctx.lineTo(-8, 9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', cx, cy - 14);
  }

  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.fillStyle = f.color;
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x - state.camera.x, f.y - state.camera.y - (1 - f.life) * 30);
    ctx.globalAlpha = 1;
  }

  if (p.health < 30 || p.hunger < 20) {
    const pulse = 0.12 + 0.08 * Math.sin(state.time * 5);
    ctx.fillStyle = `rgba(200,30,20,${pulse})`;
    ctx.fillRect(0, 0, VIEW_W, 10);
    ctx.fillRect(0, VIEW_H - 10, VIEW_W, 10);
    ctx.fillRect(0, 0, 10, VIEW_H);
    ctx.fillRect(VIEW_W - 10, 0, 10, VIEW_H);
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10,12,28,0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBERFALL', VIEW_W / 2, 170);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('Lantern of the Hollow', VIEW_W / 2, 210);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#d8c9a8';
  const lines = [
    'You are Wren, keeper of the last lantern in the Hollow.',
    'Gather wood, stone and berries by day. Build a campfire before dark.',
    'When night falls the gloamwolves come — firelight is the only thing they fear.',
    'Survive three nights, raise the Signal Pyre, and light it at dawn to win.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 268 + i * 26));
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('WASD move  •  Mouse aim, Click to swing  •  E gather  •  1-5 craft  •  F eat berry  •  G eat meal', VIEW_W / 2, 420);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 22px sans-serif';
  const blink = 0.6 + 0.4 * Math.sin(state.time * 3);
  ctx.globalAlpha = blink;
  ctx.fillText('Click anywhere to begin', VIEW_W / 2, 480);
  ctx.globalAlpha = 1;
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#d8c9a8';
  ctx.fillText('An original game — no network, no downloads, just the Hollow.', VIEW_W / 2, 530);
}

function drawEnd(ctx, state, won) {
  ctx.fillStyle = won ? 'rgba(20,40,20,0.78)' : 'rgba(30,8,8,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = won ? '#ffd76a' : '#ff8c7a';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(won ? 'THE SIGNAL BURNS' : 'THE LANTERN GOES OUT', VIEW_W / 2, 240);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '20px sans-serif';
  const lines = won
    ? [
        'Dawn breaks over the Hollow and the pyre answers from the far hills.',
        `You survived ${state.day} days, gathered ${state.stats.gathered} resources,`,
        `built ${state.stats.built} things and drove off ${state.stats.wolvesBeaten} gloamwolves.`,
      ]
    : [
        `Wren fell on Day ${state.day}, ${timeLabel(state.cycleTime)} — the Hollow keeps its dark a little longer.`,
        `You gathered ${state.stats.gathered} resources and built ${state.stats.built} things.`,
        'Press R to try again — the Hollow is patient, and so is the dawn.',
      ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 300 + i * 30));
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('Press R to play again', VIEW_W / 2, 430);
}

export function drawGame(ctx, state) {
  const cam = state.camera;
  drawGround(ctx, cam, state);
  const drawables = [];
  for (const node of state.world.nodes) drawables.push({ y: node.y, draw: (c) => {
    if (node.kind === 'tree') drawTree(c, node, cam, state.time);
    else if (node.kind === 'rock') drawRock(c, node, cam);
    else drawBush(c, node, cam, state.time);
  } });
  for (const s of state.world.structures) drawables.push({ y: s.y, draw: (c) => {
    if (s.kind === 'campfire') drawCampfire(c, s, cam, state.time);
    else if (s.kind === 'palisade') drawPalisade(c, s, cam);
    else drawPyre(c, s, cam, state.time, state.cycleTime);
  } });
  for (const p of state.world.pickups) drawables.push({ y: p.y, draw: (c) => drawPickup(c, p, cam, state.time) });
  for (const wolf of state.wolves) {
    if (wolf.dead) continue;
    drawables.push({ y: wolf.y, draw: (c) => drawWolf(c, wolf, cam, state.time) });
  }
  drawables.push({ y: state.player.y, draw: (c) => drawPlayer(c, state.player, cam, state.time) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw(ctx);
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  applyNightLighting(ctx, state, cam);
  drawWeather(ctx, state, state.time);
  if (state.phase === 'playing' || state.phase === 'paused') {
    drawHud(ctx, state);
  }
  if (state.phase === 'paused') {
    ctx.fillStyle = 'rgba(10,12,28,0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Paused', VIEW_W / 2, VIEW_H / 2);
    ctx.font = '18px sans-serif';
    ctx.fillText('Press P to keep playing', VIEW_W / 2, VIEW_H / 2 + 40);
  }
  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.phase === 'won') drawEnd(ctx, state, true);
  if (state.phase === 'lost') drawEnd(ctx, state, false);
}
