// Lumen Drift — keyboard + mouse input. The wisp answers in the same frame: pointer
// position is read straight off the event, keys are a live set the world reads each step.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pointer: { x: 0, y: 0, active: false, down: false },
    pressed: new Set(), // keys pressed since last consume (edge-triggered actions)
  };

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.key)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(event.key.toLowerCase());
    input.keys.add(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  window.addEventListener('blur', () => input.keys.clear());

  const track = (event) => {
    const rect = canvas.getBoundingClientRect();
    input.pointer.x = event.clientX - rect.left;
    input.pointer.y = event.clientY - rect.top;
    input.pointer.active = true;
  };
  canvas.addEventListener('pointermove', track);
  canvas.addEventListener('pointerdown', (event) => {
    track(event);
    input.pointer.down = true;
    input.pressed.add('pointer');
  });
  window.addEventListener('pointerup', () => {
    input.pointer.down = false;
  });
  canvas.addEventListener('pointerleave', () => {
    input.pointer.active = false;
  });

  /** Edge-triggered keys/pointer since the last call (consumed). */
  input.consumePressed = () => {
    const out = input.pressed;
    input.pressed = new Set();
    return out;
  };

  /** Steering vector from WASD/arrows, normalised; {x:0,y:0} when no key is held. */
  input.keyVector = () => {
    let x = 0;
    let y = 0;
    if (input.keys.has('a') || input.keys.has('arrowleft')) x -= 1;
    if (input.keys.has('d') || input.keys.has('arrowright')) x += 1;
    if (input.keys.has('w') || input.keys.has('arrowup')) y -= 1;
    if (input.keys.has('s') || input.keys.has('arrowdown')) y += 1;
    if (x !== 0 && y !== 0) {
      const len = Math.hypot(x, y);
      x /= len;
      y /= len;
    }
    return { x, y };
  };

  return input;
}
