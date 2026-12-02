// input.js — keyboard and mouse steering, read fresh every frame so controls answer instantly.

export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 640, y: 500, down: false, active: false };
  let pressedOnce = new Set();

  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener("keydown", (event) => {
    const code = event.code;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) event.preventDefault();
    if (!keys.has(code)) pressedOnce.add(code);
    keys.add(code);
  });
  window.addEventListener("keyup", (event) => keys.delete(event.code));
  canvas.addEventListener("mousemove", (event) => {
    const p = toGameCoords(event);
    mouse.x = p.x; mouse.y = p.y; mouse.active = true;
  });
  canvas.addEventListener("mousedown", (event) => {
    const p = toGameCoords(event);
    mouse.x = p.x; mouse.y = p.y; mouse.down = true; mouse.active = true;
    pressedOnce.add("MouseDown");
  });
  window.addEventListener("mouseup", () => { mouse.down = false; });

  return {
    axisX() {
      let x = 0;
      if (keys.has("ArrowLeft") || keys.has("KeyA")) x -= 1;
      if (keys.has("ArrowRight") || keys.has("KeyD")) x += 1;
      return x;
    },
    axisY() {
      let y = 0;
      if (keys.has("ArrowUp") || keys.has("KeyW")) y -= 1;
      if (keys.has("ArrowDown") || keys.has("KeyS")) y += 1;
      return y;
    },
    usingKeys() {
      return this.axisX() !== 0 || this.axisY() !== 0;
    },
    mouse,
    consumePress(code) {
      if (pressedOnce.has(code)) { pressedOnce.delete(code); return true; }
      return false;
    },
    endFrame() { pressedOnce = new Set([...pressedOnce].filter((c) => c === "__never__")); },
    clearPresses() { pressedOnce.clear(); },
  };
}
