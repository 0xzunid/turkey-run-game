// Turkey Run: everything drawn on the canvas.
// One clear job: turn the world state into a readable autumn scene —
// the turkey, the farmer, the oven and the knife, the HUD and the menus.
// All art is drawn from code; there are no image files and no network.

import { GAME, STAGES, PALETTE } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 'bold', font = 'system-ui, sans-serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function textStroke(ctx, str, x, y, size, color, stroke, align = 'left') {
  ctx.font = `900 ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.lineWidth = Math.max(3, size / 9);
  ctx.strokeStyle = stroke;
  ctx.lineJoin = 'round';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// --- scenery ---------------------------------------------------------------

function drawSky(ctx, world, w, h) {
  const stage = STAGES[world.stageIndex];
  const g = ctx.createLinearGradient(0, 0, 0, GAME.groundY);
  g.addColorStop(0, stage.sky[0]);
  g.addColorStop(1, stage.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, GAME.groundY);

  // A low autumn sun and a few drifting clouds.
  const sunX = w - 190;
  const sunY = 110;
  ctx.fillStyle = '#fff3c4';
  ellipse(ctx, sunX, sunY, 46, 46);
  ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
  ellipse(ctx, sunX, sunY, 66, 66);
  ctx.fillStyle = 'rgba(255, 250, 235, 0.85)';
  const drift = (world.distance * 6) % (w + 400);
  for (let i = 0; i < 3; i++) {
    const cx = ((drift + i * 430) % (w + 360)) - 180;
    const cy = 70 + i * 42;
    ellipse(ctx, cx, cy, 64, 20);
    ellipse(ctx, cx + 44, cy + 8, 46, 16);
    ellipse(ctx, cx - 46, cy + 10, 40, 14);
  }
}

function drawGround(ctx, world, w) {
  const stage = STAGES[world.stageIndex];
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GAME.groundY, w, GAME.height - GAME.groundY);
  // Grass tufts scrolling past, and the three run lanes.
  ctx.fillStyle = stage.grass;
  ctx.fillRect(0, GAME.groundY, w, 10);
  const offset = (world.distance * 14) % 90;
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (let x = -offset; x < w; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, GAME.groundY + 10);
    ctx.lineTo(x + 8, GAME.groundY + 26);
    ctx.moveTo(x + 16, GAME.groundY + 10);
    ctx.lineTo(x + 24, GAME.groundY + 24);
    ctx.stroke();
  }
  // Lane guides: faint dashed lines so the player reads the lanes.
  ctx.setLineDash([14, 18]);
  ctx.strokeStyle = 'rgba(255, 233, 176, 0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 2; i++) {
    const y = GAME.groundY + (GAME.lanes[i] + GAME.lanes[i + 1]) / 2 + 22;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // Stage dressing on the horizon: barn, fence posts, kitchen roofline.
  ctx.fillStyle = stage.accent;
  if (world.stageIndex === 0) {
    const bx = w - ((world.distance * 14) % 1400) - 100;
    ctx.fillRect(bx, GAME.groundY - 110, 150, 110);
    ctx.beginPath();
    ctx.moveTo(bx - 12, GAME.groundY - 110);
    ctx.lineTo(bx + 75, GAME.groundY - 168);
    ctx.lineTo(bx + 162, GAME.groundY - 110);
    ctx.closePath();
    ctx.fill();
  } else if (world.stageIndex === 1) {
    for (let x = -((world.distance * 14) % 120); x < w; x += 120) {
      ctx.fillRect(x, GAME.groundY - 46, 10, 46);
      ctx.fillRect(x, GAME.groundY - 46, 120, 8);
    }
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let x = -((world.distance * 14) % 200); x < w; x += 200) {
      ctx.fillRect(x, GAME.groundY - 190, 150, 14);
    }
    ctx.fillStyle = stage.accent;
    for (let x = -((world.distance * 14) % 200); x < w; x += 200) {
      ctx.fillRect(x + 20, GAME.groundY - 176, 34, 176);
    }
  }
}

// --- actors ----------------------------------------------------------------

function drawTurkey(ctx, world, x, y, scale = 1, alpha = 1) {
  const t = world.turkey;
  const bob = Math.sin(t.runPhase * 2) * 3 * scale;
  const stumble = t.stumble > 0 ? Math.sin(t.runPhase * 9) * 6 : 0;
  ctx.save();
  ctx.translate(x + stumble, y + bob);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;
  // Tail fan, fanned behind the body.
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.rotate((i * 0.42) - Math.PI / 2);
    ctx.fillStyle = i % 2 === 0 ? PALETTE.feather : PALETTE.featherTip;
    ctx.beginPath();
    ctx.ellipse(-34, -6, 9, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body, breast and wing.
  ctx.fillStyle = PALETTE.turkeyBody;
  ellipse(ctx, 0, 0, 30, 26);
  ctx.fillStyle = PALETTE.turkeyLight;
  ellipse(ctx, 12, 8, 20, 16);
  ctx.fillStyle = PALETTE.turkeyDark;
  ctx.beginPath();
  ctx.ellipse(-6, -2, 16, 13, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // Head, beak, wattle and eye.
  ctx.fillStyle = PALETTE.turkeyBody;
  ellipse(ctx, 26, -26, 13, 12);
  ctx.fillStyle = PALETTE.beak;
  ctx.beginPath();
  ctx.moveTo(36, -30);
  ctx.lineTo(50, -25);
  ctx.lineTo(36, -21);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.wattle;
  ellipse(ctx, 32, -16, 4, 8);
  ctx.fillStyle = '#1d1210';
  ellipse(ctx, 30, -29, 2.6, 3.4);
  // Running legs.
  const legSwing = Math.sin(t.runPhase * 2) * 9;
  ctx.strokeStyle = PALETTE.beak;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, 22);
  ctx.lineTo(-6 + legSwing, 34);
  ctx.moveTo(8, 22);
  ctx.lineTo(8 - legSwing, 34);
  ctx.stroke();
  ctx.restore();
}

function drawFarmer(ctx, world) {
  const f = world.farmer;
  const x = GAME.turkeyX - 60 - f.gap;
  if (x < -160) return; // off screen while the run goes well
  const y = GAME.groundY + GAME.lanes[1];
  const bob = Math.sin(f.runPhase * 2) * 4;
  const reach = f.lunge > 0 ? 14 : 0;
  ctx.save();
  ctx.translate(x, y + bob);
  // Legs, body, arms reaching for the turkey.
  const swing = Math.sin(f.runPhase * 2) * 11;
  ctx.strokeStyle = '#2c2c34';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -52);
  ctx.lineTo(-4 + swing, 0);
  ctx.moveTo(10, -52);
  ctx.lineTo(10 - swing, 0);
  ctx.stroke();
  ctx.fillStyle = PALETTE.farmerShirt;
  roundRect(ctx, -22, -96, 52, 48, 10);
  ctx.fill();
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(-22, -52, 52, 10);
  // Reaching arms.
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(24, -88);
  ctx.lineTo(44 + reach, -72);
  ctx.moveTo(24, -80);
  ctx.lineTo(42 + reach, -60);
  ctx.stroke();
  ctx.fillStyle = PALETTE.farmerSkin;
  ellipse(ctx, 48 + reach, -72, 6, 6);
  ellipse(ctx, 46 + reach, -60, 6, 6);
  // Head, moustache and straw hat.
  ctx.fillStyle = PALETTE.farmerSkin;
  ellipse(ctx, 8, -110, 15, 15);
  ctx.fillStyle = '#f4f4f4';
  ctx.fillRect(-2, -104, 20, 5);
  ctx.fillStyle = '#1d1210';
  ellipse(ctx, 12, -113, 2.4, 3);
  ctx.fillStyle = PALETTE.farmerHat;
  ellipse(ctx, 8, -122, 24, 6);
  ctx.fillRect(-6, -140, 28, 20);
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(-6, -124, 28, 5);
  ctx.restore();
  // "HE'S COMING!" warning when the farmer closes in.
  if (f.gap < 130) {
    const blink = Math.sin(world.time * 10) > 0;
    if (blink) textStroke(ctx, "THE FARMER'S CLOSE!", x + 30, y - 168, 24, '#ffe9b0', '#7a1500', 'center');
  }
}

// --- hazards and pickups ---------------------------------------------------

function drawOven(ctx, h) {
  const glow = 0.55 + Math.sin(h.x * 0.02) * 0.2;
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.fillStyle = PALETTE.ovenBody;
  roundRect(ctx, 0, -h.h, h.w, h.h, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.ovenGlow;
  ctx.globalAlpha = glow;
  roundRect(ctx, 8, -h.h + 26, h.w - 16, 54, 6);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(8, -h.h + 92, h.w - 16, 8);
  ctx.fillStyle = '#c9c9d4';
  for (let i = 0; i < 3; i++) ctx.fillRect(14 + i * 18, -h.h + 10, 10, 6);
  // Heat shimmer marks above the oven mouth.
  ctx.strokeStyle = `rgba(255, 122, 26, ${0.5 + glow * 0.3})`;
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const sx = 14 + i * 20;
    ctx.beginPath();
    ctx.moveTo(sx, -h.h - 6);
    ctx.quadraticCurveTo(sx + 6, -h.h - 20, sx, -h.h - 32);
    ctx.stroke();
  }
  ctx.restore();
}

function drawKnife(ctx, h) {
  const drop = h.dropY || 0;
  ctx.save();
  ctx.translate(h.x, h.y + drop);
  // Warning shadow on the ground while the knife hangs above.
  if (drop < 0) {
    ctx.fillStyle = 'rgba(255, 59, 48, 0.35)';
    ctx.beginPath();
    ctx.ellipse(h.w / 2, -drop + 4, h.w * 0.7, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff3b30';
    ctx.font = '900 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', h.w / 2, -drop - 8);
  }
  ctx.rotate(0.5);
  ctx.fillStyle = PALETTE.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(0, -h.h);
  ctx.lineTo(h.w, -h.h + 26);
  ctx.lineTo(h.w, -h.h + 62);
  ctx.lineTo(0, -h.h + 40);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.knifeHandle;
  roundRect(ctx, -6, -h.h - 26, 18, 30, 5);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(6, -h.h + 6, h.w - 14, 5);
  ctx.restore();
}

function drawHay(ctx, h) {
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.fillStyle = PALETTE.hay;
  ellipse(ctx, h.w / 2, -h.h / 2, h.w / 2, h.h / 2);
  ctx.strokeStyle = '#b57f2a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(h.w / 2, -h.h / 2, h.w / 2 - 8, h.h / 2 - 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(8, -h.h + 10);
  ctx.lineTo(h.w - 8, -12);
  ctx.moveTo(h.w - 8, -h.h + 10);
  ctx.lineTo(8, -12);
  ctx.stroke();
  ctx.restore();
}

function drawFence(ctx, h) {
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.fillStyle = PALETTE.fence;
  ctx.fillRect(0, -h.h, 8, h.h);
  ctx.fillRect(h.w - 8, -h.h, 8, h.h);
  ctx.fillRect(0, -h.h + 6, h.w, 9);
  ctx.fillRect(0, -h.h / 2, h.w, 9);
  ctx.beginPath();
  ctx.moveTo(4, -h.h - 6);
  ctx.lineTo(4, -h.h + 6);
  ctx.lineTo(12, -h.h - 2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(h.w - 4, -h.h - 6);
  ctx.lineTo(h.w - 4, -h.h + 6);
  ctx.lineTo(h.w - 12, -h.h - 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPickup(ctx, p) {
  const bobY = p.y + Math.sin(p.bob) * 4;
  ctx.save();
  ctx.translate(p.x, bobY);
  if (p.kind === 'corn') {
    ctx.fillStyle = PALETTE.corn;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 18, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a91c';
    for (let i = -1; i <= 1; i++) {
      ctx.fillRect(i * 6 - 1, -12, 2, 24);
    }
    ctx.fillStyle = '#5da24a';
    ctx.beginPath();
    ctx.moveTo(-8, 14);
    ctx.lineTo(0, 26);
    ctx.lineTo(8, 14);
    ctx.closePath();
    ctx.fill();
  } else if (p.kind === 'pie') {
    ctx.fillStyle = '#f2d8a7';
    ctx.beginPath();
    ctx.moveTo(-16, 10);
    ctx.lineTo(16, 10);
    ctx.lineTo(0, -14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.pie;
    ctx.beginPath();
    ctx.moveTo(-12, 8);
    ctx.lineTo(12, 8);
    ctx.lineTo(0, -9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ellipse(ctx, 0, -4, 5, 4);
  } else {
    // Golden feather: a spare life, glowing.
    const glow = 0.6 + Math.sin(p.bob * 2) * 0.25;
    ctx.fillStyle = `rgba(255, 210, 63, ${glow})`;
    ellipse(ctx, 0, 0, 24, 24);
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath();
    ctx.ellipse(0, 0, 6, 16, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c98a2e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(-4, 14);
    ctx.stroke();
  }
  ctx.restore();
}

// --- HUD and screens --------------------------------------------------------

function drawHud(ctx, world, w) {
  const stage = STAGES[world.stageIndex];
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, 16, 14, 330, 92, 12);
  ctx.fill();
  text(ctx, `SCORE  ${Math.floor(world.score)}`, 32, 48, 26, PALETTE.hudText);
  text(ctx, `DISTANCE  ${Math.floor(world.distance)} / ${GAME.escapeDistance} m`, 32, 78, 20, '#ffd23f');
  // Lives as little feathers.
  for (let i = 0; i < GAME.startLives; i++) {
    const x = 32 + i * 34;
    const y = 92;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = i < world.lives ? '#ffe9b0' : 'rgba(255,233,176,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 6, 13, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  text(ctx, 'LIVES', 140, 98, 16, PALETTE.hudText);
  if (world.combo >= 2) {
    text(ctx, `COMBO x${world.combo}`, 190, 98, 16, '#ffd23f');
  }
  // Stage + farmer proximity on the right.
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, w - 346, 14, 330, 92, 12);
  ctx.fill();
  text(ctx, stage.name, w - 330, 48, 22, PALETTE.hudText);
  const progress = Math.min(1, world.distance / GAME.escapeDistance);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, w - 330, 60, 298, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#7ddc5a';
  roundRect(ctx, w - 330, 60, 298 * progress, 10, 5);
  ctx.fill();
  text(ctx, 'ESCAPE PROGRESS', w - 330, 92, 14, '#cfe8b0');
  // Farmer proximity bar, bottom centre.
  const gapRatio = Math.max(0, Math.min(1, world.farmer.gap / GAME.farmerRestGap));
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, w / 2 - 170, GAME.height - 52, 340, 36, 10);
  ctx.fill();
  text(ctx, 'FARMER', w / 2 - 156, GAME.height - 27, 15, '#ffb3ab');
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, w / 2 - 84, GAME.height - 38, 200, 12, 6);
  ctx.fill();
  ctx.fillStyle = gapRatio > 0.5 ? '#7ddc5a' : gapRatio > 0.25 ? '#ffd23f' : '#ff3b30';
  roundRect(ctx, w / 2 - 84, GAME.height - 38, 200 * gapRatio, 12, 6);
  ctx.fill();
  text(ctx, 'TURKEY', w / 2 + 128, GAME.height - 27, 15, '#ffe9b0');
  // Stage banner.
  if (world.stageFlash > 0) {
    const a = Math.min(1, world.stageFlash);
    ctx.save();
    ctx.globalAlpha = a;
    textStroke(ctx, world.stageFlashName, w / 2, 240, 54, '#ffe9b0', 'rgba(60,20,0,0.85)', 'center');
    text(ctx, STAGES[world.stageIndex].caption, w / 2, 276, 22, '#fff3c4', 'center');
    ctx.restore();
  }
  // Score popups.
  for (const p of world.popups) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    textStroke(ctx, p.text, p.x, p.y, 22, p.color, 'rgba(0,0,0,0.6)', 'center');
    ctx.restore();
  }
}

function drawTitle(ctx, world, w, h, best) {
  drawSky(ctx, world, w, h);
  drawGround(ctx, world, w);
  ctx.fillStyle = 'rgba(20, 12, 6, 0.45)';
  ctx.fillRect(0, 0, w, h);
  // A proud turkey posing at the left of the title screen, clear of the
  // text, drawn after the dimming overlay so it stays vivid.
  drawTurkey(ctx, { ...world, turkey: { ...world.turkey, runPhase: 1.2, stumble: 0 } }, 175, GAME.groundY - 70, 1.9);
  textStroke(ctx, 'TURKEY RUN', w / 2, 150, 96, '#ffe9b0', '#7a2d00', 'center');
  textStroke(ctx, 'A THANKSGIVING ESCAPE', w / 2, 200, 30, '#ffd23f', '#7a2d00', 'center');
  text(ctx, 'Thanksgiving is coming. The farmer is sharpening his carving knife,', w / 2, 258, 22, '#fff3c4', 'center');
  text(ctx, 'the oven is already hot — and you are the main course. RUN!', w / 2, 288, 22, '#fff3c4', 'center');
  // Start button.
  const bx = w / 2 - 150;
  const by = 330;
  ctx.fillStyle = '#d92638';
  roundRect(ctx, bx, by, 300, 66, 14);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, bx, by, 300, 10, 8);
  ctx.fill();
  text(ctx, '▶  START THE RUN', w / 2, by + 43, 28, '#ffffff', 'center');
  text(ctx, 'or press ENTER', w / 2, by + 96, 17, '#ffe9b0', 'center');
  // Controls.
  text(ctx, '↑ / W  lane up      ↓ / S  lane down      SPACE  hop over hay & fences', w / 2, 486, 20, '#ffe9b0', 'center');
  text(ctx, 'Click a lane to run there · click the turkey to hop · P pause · M mute', w / 2, 514, 18, '#e8d9b0', 'center');
  text(ctx, 'Dodge the OVEN and the falling CARVING KNIFE. Eat corn for points.', w / 2, 546, 18, '#e8d9b0', 'center');
  text(ctx, 'Reach the woods at 1500 m to escape. Three hits and the farmer has you.', w / 2, 572, 18, '#e8d9b0', 'center');
  if (best > 0) text(ctx, `BEST SCORE: ${best}`, w / 2, 622, 20, '#ffd23f', 'center');
  text(ctx, 'An original game — no turkeys were harmed in the making (yet).', w / 2, 686, 15, 'rgba(255,233,176,0.7)', 'center');
}

function drawEnd(ctx, world, w, h, best) {
  const escaped = world.escaped;
  ctx.fillStyle = escaped ? 'rgba(18, 60, 20, 0.72)' : 'rgba(60, 10, 6, 0.72)';
  ctx.fillRect(0, 0, w, h);
  if (escaped) {
    drawTurkey(ctx, { ...world, turkey: { ...world.turkey, runPhase: 1.2, stumble: 0 } }, w / 2, 300, 2.4);
    textStroke(ctx, 'ESCAPED!', w / 2, 150, 84, '#b8f79a', '#123c14', 'center');
    text(ctx, 'You made it to the woods — no Thanksgiving dinner for you!', w / 2, 200, 24, '#e8ffd9', 'center');
    text(ctx, 'The farmer is still looking. The turkey is already gone.', w / 2, 232, 20, '#cfe8b0', 'center');
  } else {
    // The farmer stands over the caught turkey, both clear of the
    // results panel: farmer left, turkey beside him.
    const fWorld = { ...world, farmer: { ...world.farmer, gap: 150, lunge: 0, runPhase: 0 } };
    drawFarmer(ctx, fWorld);
    drawTurkey(ctx, { ...world, turkey: { ...world.turkey, runPhase: 0, stumble: 0 } }, 260, GAME.groundY - 40, 1.4, 0.9);
    textStroke(ctx, 'CAUGHT!', w / 2, 150, 84, '#ffb3ab', '#5a0d00', 'center');
    text(ctx, 'The farmer got you. The oven was already warm…', w / 2, 200, 24, '#ffe9b0', 'center');
    text(ctx, 'So close — the woods were just ahead.', w / 2, 232, 20, '#e8d9b0', 'center');
  }
  // Results panel.
  const px = w / 2 - 260;
  const py = 400;
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, px, py, 520, 150, 14);
  ctx.fill();
  text(ctx, `SCORE  ${Math.floor(world.score)}`, w / 2, py + 44, 30, PALETTE.hudText, 'center');
  text(ctx, `DISTANCE  ${Math.floor(world.distance)} m  ·  CORN ${world.cornEaten}  ·  BEST COMBO x${world.bestCombo}`, w / 2, py + 82, 19, '#ffd23f', 'center');
  const bestLine = world.score >= best && best > 0 ? `NEW BEST! ${Math.floor(best)}` : `BEST  ${Math.floor(best)}`;
  text(ctx, bestLine, w / 2, py + 116, 19, '#b8f79a', 'center');
  // Restart button.
  const bx = w / 2 - 150;
  const by = 590;
  ctx.fillStyle = '#d92638';
  roundRect(ctx, bx, by, 300, 66, 14);
  ctx.fill();
  text(ctx, '↻  RUN AGAIN', w / 2, by + 43, 28, '#ffffff', 'center');
  text(ctx, 'or press R / ENTER', w / 2, by + 96, 17, '#ffe9b0', 'center');
}

function drawPaused(ctx, w, h) {
  ctx.fillStyle = 'rgba(10, 8, 4, 0.6)';
  ctx.fillRect(0, 0, w, h);
  textStroke(ctx, 'PAUSED', w / 2, h / 2 - 10, 64, '#ffe9b0', '#3a1c00', 'center');
  text(ctx, 'Press P or click to keep running', w / 2, h / 2 + 36, 20, '#fff3c4', 'center');
}

// --- top-level render -------------------------------------------------------

export function render(ctx, game) {
  const { world, phase, best } = game;
  const w = GAME.width;
  const h = GAME.height;
  ctx.clearRect(0, 0, w, h);

  if (phase === 'title') {
    drawTitle(ctx, world, w, h, best);
    return;
  }
  if (phase === 'end') {
    drawSky(ctx, world, w, h);
    drawGround(ctx, world, w);
    drawEnd(ctx, world, w, h, best);
    return;
  }

  // Playing (and paused): the world, then the HUD.
  drawSky(ctx, world, w, h);
  drawGround(ctx, world, w);
  for (const p of world.pickups) drawPickup(ctx, p);
  for (const hz of world.hazards) {
    if (hz.kind === 'oven') drawOven(ctx, hz);
    else if (hz.kind === 'knife') drawKnife(ctx, hz);
    else if (hz.kind === 'hay') drawHay(ctx, hz);
    else drawFence(ctx, hz);
  }
  drawFarmer(ctx, world);
  const t = world.turkey;
  const blink = t.invulnerable > 0 && Math.floor(world.time * 12) % 2 === 0;
  drawTurkey(ctx, world, GAME.turkeyX, t.y, 1, blink ? 0.35 : 1);
  drawHud(ctx, world, w);
  if (phase === 'paused') drawPaused(ctx, w, h);
}

// Button hit-boxes, shared with main.js so clicks land on the same
// rectangles the canvas draws.
export const BUTTONS = {
  start: { x: GAME.width / 2 - 150, y: 330, w: 300, h: 66 },
  again: { x: GAME.width / 2 - 150, y: 590, w: 300, h: 66 },
};

export function insideButton(box, x, y) {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}
