// Keyboard + mouse input, translated into game intents for main.js.
export function createInput(canvas, toLogical) {
  const input = {
    held: false,          // Space or mouse button currently down
    pressed: false,       // went down this frame (consumed by main)
    released: false,      // went up this frame
    mouseX: 640,
    mouseY: 400,
    keys: new Set(),      // discrete key presses this frame
    click: null,          // {x, y} of a completed click this frame
  };
  let downAt = null;

  const press = (x, y) => { if (!input.held) { input.held = true; input.pressed = true; downAt = { x, y }; } };
  const release = (x, y) => {
    if (input.held) {
      input.held = false;
      input.released = true;
      if (downAt && Math.hypot(x - downAt.x, y - downAt.y) < 14) input.click = { x, y };
    }
    downAt = null;
  };

  canvas.addEventListener('pointermove', (e) => {
    const p = toLogical(e);
    input.mouseX = p.x; input.mouseY = p.y;
  });
  canvas.addEventListener('pointerdown', (e) => {
    const p = toLogical(e);
    input.mouseX = p.x; input.mouseY = p.y;
    press(p.x, p.y);
  });
  window.addEventListener('pointerup', (e) => {
    const p = toLogical(e);
    release(p.x, p.y);
  });
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'Space') { e.preventDefault(); press(input.mouseX, input.mouseY); }
    else input.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') release(input.mouseX, input.mouseY);
  });
  return input;
}

export function consumeFrame(input) {
  input.pressed = false;
  input.released = false;
  input.click = null;
  input.keys.clear();
}
