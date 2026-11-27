// Turkey Run: keyboard + mouse input, kept apart from game logic.
// One clear job: turn raw events into named intents the game loop reads.
//
// Keyboard: ArrowUp/W lane up, ArrowDown/S lane down, Space jump,
// Enter start/restart, R restart, P pause, M mute.
// Mouse: click a lane row to run there, click the turkey to hop,
// click the on-screen buttons (START, PLAY AGAIN, PAUSE).

export function createInput(canvas) {
  const pressed = new Set();
  const queue = [];
  let mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };
  let onKey = null;

  function push(action) {
    queue.push(action);
  }

  function keyName(event) {
    const k = event.key;
    if (k === ' ') return 'Space';
    if (k.length === 1) return k.toUpperCase();
    return k;
  }

  function onKeyDown(event) {
    const key = keyName(event);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    pressed.add(key);
    if (key === 'ArrowUp' || key === 'W') push('laneUp');
    if (key === 'ArrowDown' || key === 'S') push('laneDown');
    if (key === 'Space') push('jump');
    if (key === 'Enter') push('confirm');
    if (key === 'R') push('restart');
    if (key === 'P') push('pause');
    if (key === 'M') push('mute');
    if (onKey) onKey(key);
  }

  function onKeyUp(event) {
    pressed.delete(keyName(event));
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function onPointerDown(event) {
    const p = canvasPoint(event);
    mouse = { x: p.x, y: p.y, clicked: true, clickX: p.x, clickY: p.y };
    push('click');
  }

  function onPointerMove(event) {
    const p = canvasPoint(event);
    mouse.x = p.x;
    mouse.y = p.y;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);

  return {
    // Drain the intents queued since the last frame, in order.
    drain() {
      const out = queue.splice(0, queue.length);
      return out;
    },
    // The latest mouse position, in game coordinates.
    mouse() {
      return mouse;
    },
    // True until the next drain after a click happened.
    consumeClick() {
      if (!mouse.clicked) return null;
      mouse.clicked = false;
      return { x: mouse.clickX, y: mouse.clickY };
    },
    isDown(key) {
      return pressed.has(key);
    },
    // Test hooks and the playtest harness use this to watch raw keys.
    setKeyListener(fn) {
      onKey = fn;
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
    },
  };
}
