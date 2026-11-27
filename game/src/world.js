// Turkey Run: the world — the turkey, the farmer, the hazards and the
// pickups, and the rules that move them. One clear job: simulation only;
// drawing lives in render.js, the loop lives in main.js.

import { GAME, SPEED, SPAWN, SCORE, STAGES } from './config.js';
import { makeRng, pick, range, chance } from './random.js';

// Hazard shapes. Ovens are tall (change lane); hay and fences are low
// (hop over them); knives fall from above with a warning shadow.
const HAZARD_TYPES = {
  oven: { w: 74, h: 150, jumpable: false, label: 'OVEN' },
  knife: { w: 46, h: 120, jumpable: false, label: 'KNIFE', falls: true },
  hay: { w: 64, h: 52, jumpable: true, label: 'HAY BALE' },
  fence: { w: 70, h: 58, jumpable: true, label: 'FENCE' },
};

const PICKUP_TYPES = {
  corn: { r: 16, value: SCORE.corn },
  pie: { r: 18, value: SCORE.pie },
  feather: { r: 16, value: SCORE.feather },
};

export function createWorld(seed) {
  const rng = makeRng(seed);
  return {
    seed,
    rng,
    distance: 0,
    score: 0,
    lives: GAME.startLives,
    combo: 0,
    bestCombo: 0,
    speed: SPEED.start,
    turkey: {
      lane: 1, // 0 top, 1 middle, 2 bottom
      y: GAME.groundY + GAME.lanes[1],
      vy: 0,
      jumping: false,
      runPhase: 0,
      stumble: 0, // seconds left of the stumble wobble
      invulnerable: 0,
    },
    farmer: {
      // Gap in px behind the turkey. Grows when the run goes well,
      // shrinks on every hit. Zero means caught.
      gap: GAME.farmerRestGap,
      lunge: 0,
      runPhase: 0,
    },
    hazards: [],
    pickups: [],
    popups: [],
    nextWaveAt: SPAWN.firstWaveAt,
    stageIndex: 0,
    stageFlash: 0, // seconds left of the "new stage" banner
    stageFlashName: '',
    cornEaten: 0,
    piesEaten: 0,
    feathersEaten: 0,
    hitsTaken: 0,
    escaped: false,
    caught: false,
    time: 0,
  };
}

export function stageFor(distance) {
  for (let i = STAGES.length - 1; i >= 0; i--) {
    if (distance >= STAGES[i].from) return i;
  }
  return 0;
}

function speedFor(distance) {
  return Math.min(SPEED.max, SPEED.start + distance * SPEED.rampPerMetre);
}

function gapFor(distance) {
  return Math.max(SPAWN.gapMin, SPAWN.gapStart - distance * SPAWN.gapShrinkPerMetre);
}

function doubleChanceFor(distance) {
  return Math.min(
    SPAWN.doubleChanceMax,
    SPAWN.doubleChanceStart + distance * 0.00022,
  );
}

// Pick the hazard kinds a wave may use in this stage.
function hazardPoolFor(stageIndex) {
  if (stageIndex === 0) return ['hay', 'fence', 'oven'];
  if (stageIndex === 1) return ['hay', 'fence', 'oven', 'knife'];
  return ['oven', 'knife', 'knife', 'hay', 'fence'];
}

function spawnWave(world) {
  const { rng } = world;
  const stage = stageFor(world.distance);
  const pool = hazardPoolFor(stage);
  const lanes = [0, 1, 2].sort(() => rng() - 0.5);
  const count = chance(rng, doubleChanceFor(world.distance)) ? 2 : 1;
  const spawnX = GAME.width + 120;
  const used = new Set();

  for (let i = 0; i < count; i++) {
    const lane = lanes[i];
    used.add(lane);
    const kind = pick(rng, pool);
    const def = HAZARD_TYPES[kind];
    const h = {
      kind,
      lane,
      x: spawnX + i * range(rng, 90, 170),
      y: GAME.groundY + GAME.lanes[lane],
      w: def.w,
      h: def.h,
      jumpable: def.jumpable,
      // Knives start above the screen and drop in.
      dropY: def.falls ? -160 : null,
      dropVy: 0,
      warned: false,
      passed: false,
    };
    world.hazards.push(h);
  }

  // Pickups ride the free lane, so a careful player is rewarded.
  const freeLane = lanes.find((l) => !used.has(l));
  if (freeLane !== undefined) {
    if (chance(rng, SPAWN.featherChance)) {
      world.pickups.push({
        kind: 'feather',
        lane: freeLane,
        x: spawnX + 40,
        y: GAME.groundY + GAME.lanes[freeLane] - 46,
        r: PICKUP_TYPES.feather.r,
        bob: rng() * 6,
      });
    } else if (chance(rng, SPAWN.pieChance)) {
      world.pickups.push({
        kind: 'pie',
        lane: freeLane,
        x: spawnX + 40,
        y: GAME.groundY + GAME.lanes[freeLane] - 46,
        r: PICKUP_TYPES.pie.r,
        bob: rng() * 6,
      });
    } else if (chance(rng, SPAWN.cornChance)) {
      for (let c = 0; c < 3; c++) {
        world.pickups.push({
          kind: 'corn',
          lane: freeLane,
          x: spawnX + c * 56,
          y: GAME.groundY + GAME.lanes[freeLane] - 46,
          r: PICKUP_TYPES.corn.r,
          bob: rng() * 6,
        });
      }
    }
  }

  world.nextWaveAt = world.distance + gapFor(world.distance) * range(rng, 0.85, 1.25);
}

function addPopup(world, x, y, text, color) {
  world.popups.push({ x, y, text, color, life: 1.1, max: 1.1 });
}

function hitTurkey(world, hazard, audio) {
  const t = world.turkey;
  if (t.invulnerable > 0) return;
  world.lives -= 1;
  world.hitsTaken += 1;
  world.combo = 0;
  t.invulnerable = GAME.mercySeconds;
  t.stumble = 0.7;
  // The farmer lunges forward on every hit.
  world.farmer.gap = Math.max(0, world.farmer.gap - 95);
  world.farmer.lunge = 0.55;
  addPopup(world, GAME.turkeyX, t.y - 90, `OUCH! ${hazard ? HAZARD_TYPES[hazard.kind].label : 'CAUGHT'}!`, '#ff5a4e');
  if (audio) audio.hit();
  if (world.farmer.gap < 130 && audio) audio.farmerClose();
  if (world.lives <= 0) {
    world.caught = true;
    if (audio) audio.caught();
  }
}

function collectPickup(world, p, audio) {
  const def = PICKUP_TYPES[p.kind];
  if (p.kind === 'corn') {
    world.combo += 1;
    world.bestCombo = Math.max(world.bestCombo, world.combo);
    const bonus = Math.min(SCORE.comboCap, (world.combo - 1) * SCORE.comboStep);
    world.score += def.value + bonus;
    world.cornEaten += 1;
    addPopup(world, p.x, p.y - 30, `+${def.value + bonus}`, '#ffd23f');
    if (audio) audio.pickup(world.combo);
  } else if (p.kind === 'pie') {
    world.score += def.value;
    world.piesEaten += 1;
    addPopup(world, p.x, p.y - 30, `+${def.value} PIE!`, '#ff9a3d');
    if (audio) audio.pie();
  } else {
    world.score += def.value;
    world.feathersEaten += 1;
    if (world.lives < GAME.startLives) world.lives += 1;
    addPopup(world, p.x, p.y - 30, `+${def.value} +1 LIFE!`, '#ffe9b0');
    if (audio) audio.feather();
  }
}

// Advance the simulation by dt seconds. Returns events for main.js:
// 'escaped' when the turkey reaches the woods, 'caught' when the
// farmer grabs it, 'stage' when a new stage begins.
export function updateWorld(world, dt, audio) {
  const events = [];
  world.time += dt;
  const t = world.turkey;

  // Speed grows with distance; the score ticks up with every metre.
  world.speed = speedFor(world.distance);
  const dx = world.speed * dt;
  world.distance += dx / 14; // 14 px of scroll ≈ 1 metre
  world.score += dx / 14 * SCORE.perMetre;

  // Stage changes flash a banner.
  const stage = stageFor(world.distance);
  if (stage !== world.stageIndex) {
    world.stageIndex = stage;
    world.stageFlash = 2.4;
    world.stageFlashName = STAGES[stage].name;
    events.push('stage');
  }
  if (world.stageFlash > 0) world.stageFlash -= dt;

  // Lane shifting and jumping.
  const targetY = GAME.groundY + GAME.lanes[t.lane];
  if (t.jumping) {
    t.vy += SPEED.gravity * dt;
    t.y += t.vy * dt;
    if (t.y >= targetY) {
      t.y = targetY;
      t.vy = 0;
      t.jumping = false;
    }
  } else {
    const dy = targetY - t.y;
    const step = SPEED.laneShift * dt;
    t.y += Math.abs(dy) <= step ? dy : Math.sign(dy) * step;
  }
  t.runPhase += dt * (world.speed / 34);
  if (t.stumble > 0) t.stumble -= dt;
  if (t.invulnerable > 0) t.invulnerable -= dt;

  // The farmer keeps pace a little behind, closing in after hits and
  // drifting back while the turkey runs clean.
  const f = world.farmer;
  f.runPhase += dt * (world.speed / 30);
  if (f.lunge > 0) {
    f.gap = Math.max(0, f.gap - GAME.farmerLunge * dt);
    f.lunge -= dt;
  } else if (world.lives >= GAME.startLives) {
    f.gap = Math.min(GAME.farmerRestGap, f.gap + 26 * dt);
  }

  // Spawn the next wave once the turkey has run far enough.
  if (world.distance >= world.nextWaveAt) spawnWave(world);

  // Move hazards, drop the knives, check collisions.
  const turkeyBox = { x: GAME.turkeyX - 26, y: t.y - 52, w: 52, h: 56 };
  for (const h of world.hazards) {
    h.x -= dx;
    if (h.dropY !== null) {
      // A knife hangs above its lane, telegraphs, then drops.
      if (h.x < GAME.width - 120 && !h.warned) {
        h.warned = true;
        if (audio) audio.whoosh();
      }
      if (h.warned) {
        h.dropVy += 2600 * dt;
        h.dropY += h.dropVy * dt;
        if (h.dropY >= 0) {
          h.dropY = 0;
          h.dropVy = 0;
        }
      }
    }
    if (!h.passed && h.x + h.w < GAME.turkeyX - 30) {
      h.passed = true;
      world.score += 10; // small reward for clearing a hazard
    }
    const top = h.y - h.h + (h.dropY || 0);
    const overlap =
      turkeyBox.x < h.x + h.w - 8 &&
      turkeyBox.x + turkeyBox.w > h.x + 8 &&
      turkeyBox.y < h.y + 4 &&
      turkeyBox.y + turkeyBox.h > top + 10;
    // A jump clears low hazards; tall ones must be dodged by lane.
    const jumpingClear = h.jumpable && t.jumping && turkeyBox.y + turkeyBox.h < h.y - h.h * 0.45;
    if (overlap && !jumpingClear && t.invulnerable <= 0) {
      hitTurkey(world, h, audio);
      if (world.caught) events.push('caught');
    }
  }
  world.hazards = world.hazards.filter((h) => h.x + h.w > -80);

  // Pickups drift past; the turkey grabs them by running through.
  for (const p of world.pickups) {
    p.x -= dx;
    p.bob += dt * 3;
    const px = p.x;
    const py = p.y + Math.sin(p.bob) * 4;
    const near =
      Math.abs(px - GAME.turkeyX) < 44 && Math.abs(py - (t.y - 26)) < 52;
    if (near) {
      p.eaten = true;
      collectPickup(world, p, audio);
    }
  }
  world.pickups = world.pickups.filter((p) => !p.eaten && p.x > -40);

  // Popups float up and fade.
  for (const p of world.popups) {
    p.y -= 34 * dt;
    p.life -= dt;
  }
  world.popups = world.popups.filter((p) => p.life > 0);

  // Escape: the woods at the end of the kitchen.
  if (world.distance >= GAME.escapeDistance && !world.escaped) {
    world.escaped = true;
    world.score += SCORE.escapeBonus;
    events.push('escaped');
    if (audio) audio.escaped();
  }
  // Caught: the farmer's gap has closed to nothing.
  if (f.gap <= 0 && !world.caught) {
    world.caught = true;
    if (audio) audio.caught();
    events.push('caught');
  }
  return events;
}

export function moveLane(world, dir) {
  const t = world.turkey;
  const next = Math.max(0, Math.min(GAME.laneCount - 1, t.lane + dir));
  if (next !== t.lane) {
    t.lane = next;
    return true;
  }
  return false;
}

export function jumpTurkey(world, audio) {
  const t = world.turkey;
  if (t.jumping) return false;
  t.jumping = true;
  t.vy = -SPEED.jumpVelocity;
  if (audio) audio.hop();
  return true;
}
