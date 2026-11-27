// Turkey Run — Thanksgiving Escape: the game loop and the screens.
// One clear job: own the phases (title → playing → paused → end),
// wire input to the world, and keep the frame loop honest.
//
// Screenshot support: ?shot=start shows the title, ?shot=play drops the
// turkey mid-run with hazards and a live HUD, ?shot=end shows the caught
// end screen. ?seed=N fixes the hazard layout for repeatable renders.

import { GAME } from './config.js';
import { createWorld, updateWorld, moveLane, jumpTurkey, stageFor } from './world.js';
import { render, BUTTONS, insideButton } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';

const BEST_KEY = 'turkey-run-best-score';

function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    window.localStorage.setItem(BEST_KEY, String(Math.floor(score)));
  } catch {
    // Private mode or file:// — the run still counts, it just is not kept.
  }
}

function readQuery() {
  const q = new URLSearchParams(window.location.search);
  return {
    shot: q.get('shot'),
    seed: Number(q.get('seed')) || 20261127,
    // ?dist=N starts a play shot that far along the run (kitchen shots).
    dist: Number(q.get('dist')) || null,
  };
}

// Build a world that is already mid-run, for the play screenshots and
// for players who want to jump straight into the action.
function seedMidRun(world, seed, distOverride = null) {
  // Fast-forward the simulation in fixed steps so the scene is a real
  // played state, not a staged picture.
  for (let i = 0; i < 60; i++) {
    updateWorld(world, 1 / 30, null);
    if (world.caught || world.escaped) break;
  }
  // Make sure the shot has something to look at: a knife and an oven
  // in frame, some corn on a free lane, and the farmer in view.
  const lanes = [0, 1, 2];
  const free = lanes[world.turkey.lane === 1 ? 0 : 1];
  world.hazards.push({
    kind: 'knife',
    lane: 1,
    x: 860,
    y: GAME.groundY + GAME.lanes[1],
    w: 46,
    h: 120,
    jumpable: false,
    dropY: -90,
    dropVy: 0,
    warned: true,
    passed: false,
  });
  world.hazards.push({
    kind: 'oven',
    lane: 2,
    x: 1050,
    y: GAME.groundY + GAME.lanes[2],
    w: 74,
    h: 150,
    jumpable: false,
    dropY: null,
    dropVy: 0,
    warned: false,
    passed: false,
  });
  world.pickups.push({
    kind: 'corn',
    lane: free,
    x: 620,
    y: GAME.groundY + GAME.lanes[free] - 46,
    r: 16,
    bob: 0,
  });
  world.pickups.push({
    kind: 'corn',
    lane: free,
    x: 676,
    y: GAME.groundY + GAME.lanes[free] - 46,
    r: 16,
    bob: 1,
  });
  world.farmer.gap = 150;
  world.score = 480 + (seed % 300);
  world.distance = distOverride ?? 212 + (seed % 80);
  world.stageIndex = stageFor(world.distance);
}

export function startGame() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const status = document.getElementById('status');
  const input = createInput(canvas);
  const audio = createAudio();
  const { shot, seed, dist } = readQuery();

  const game = {
    phase: 'title',
    world: createWorld(seed),
    best: loadBest(),
    audio,
  };
  window.__turkeyRun = game; // playtest hook: read state, drive shots

  function setStatus(line) {
    if (status) status.textContent = line;
  }

  function startRun() {
    game.world = createWorld((seed + Math.floor(Math.random() * 100000)) >>> 0);
    game.phase = 'playing';
    audio.unlock();
    audio.gobble();
    setStatus('Running! Dodge the oven and the knife. Reach the woods at 1500 metres.');
  }

  function endRun() {
    game.phase = 'end';
    if (game.world.score > game.best) {
      game.best = Math.floor(game.world.score);
      saveBest(game.best);
    }
    setStatus(
      game.world.escaped
        ? `Escaped! Score ${Math.floor(game.world.score)}. Press R to run again.`
        : `Caught! Score ${Math.floor(game.world.score)}. Press R to run again.`,
    );
  }

  function laneYToLane(y) {
    // Clicking a lane row runs the turkey there; clicking near the
    // turkey hops instead. The lane centres sit 26 px above each lane's
    // ground line, matching where the turkey's body is drawn.
    let bestLane = 0;
    let bestDist = Infinity;
    for (let i = 0; i < GAME.laneCount; i++) {
      const ly = GAME.groundY + GAME.lanes[i] - 26;
      const d = Math.abs(y - ly);
      if (d < bestDist) {
        bestDist = d;
        bestLane = i;
      }
    }
    return bestLane;
  }

  function handleAction(action) {
    if (action === 'mute') {
      audio.setMuted(!audio.isMuted());
      return;
    }
    if (game.phase === 'title') {
      if (action === 'confirm') startRun();
      return;
    }
    if (game.phase === 'end') {
      if (action === 'confirm' || action === 'restart') startRun();
      return;
    }
    if (action === 'pause') {
      game.phase = game.phase === 'paused' ? 'playing' : 'paused';
      return;
    }
    if (game.phase !== 'playing') return;
    // Lanes run 0 (ground) to 2 (top): ArrowUp climbs to a higher lane.
    if (action === 'laneUp') moveLane(game.world, 1);
    if (action === 'laneDown') moveLane(game.world, -1);
    if (action === 'jump') jumpTurkey(game.world, audio);
  }

  function handleClick(x, y) {
    audio.unlock();
    if (game.phase === 'title') {
      if (insideButton(BUTTONS.start, x, y)) startRun();
      return;
    }
    if (game.phase === 'end') {
      if (insideButton(BUTTONS.again, x, y)) startRun();
      return;
    }
    if (game.phase === 'paused') {
      game.phase = 'playing';
      return;
    }
    if (game.phase !== 'playing') return;
    // Click on the turkey itself: hop. Anywhere else: run to that lane.
    const t = game.world.turkey;
    if (Math.abs(x - GAME.turkeyX) < 60 && Math.abs(y - t.y) < 70) {
      jumpTurkey(game.world, audio);
    } else {
      const lane = laneYToLane(y);
      const steps = lane - t.lane;
      if (steps !== 0) {
        t.lane = lane;
      }
    }
  }

  // Screenshot states: deterministic, real game states. A shot freezes
  // the simulation so the render stays exactly as staged while the
  // screenshot is taken (an unfrozen play shot can end mid-capture).
  const frozen = shot !== null;
  if (shot === 'play') {
    seedMidRun(game.world, seed, dist);
    game.phase = 'playing';
  } else if (shot === 'end') {
    seedMidRun(game.world, seed, dist);
    game.world.lives = 0;
    game.world.caught = true;
    game.world.distance = 1180 + (seed % 120);
    game.world.score = 1230 + (seed % 400);
    game.best = Math.floor(game.world.score);
    game.phase = 'end';
  } else if (shot === 'escape') {
    seedMidRun(game.world, seed, dist);
    game.world.escaped = true;
    game.world.distance = GAME.escapeDistance;
    game.world.score = 2450 + (seed % 300);
    game.best = Math.floor(game.world.score);
    game.phase = 'end';
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    for (const action of input.drain()) {
      if (action === 'click') {
        const click = input.consumeClick();
        if (click) handleClick(click.x, click.y);
      } else {
        handleAction(action);
      }
    }
    if (game.phase === 'playing' && !frozen) {
      const events = updateWorld(game.world, dt, audio);
      if (events.includes('escaped') || events.includes('caught')) endRun();
    }
    render(ctx, game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  setStatus('Turkey Run: a turkey escaping Thanksgiving dinner. Press Enter to start.');
}

document.addEventListener('DOMContentLoaded', startGame);
