const DRAG_SPEED = 0.008;
const KEY_STEP = 0.1;
const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };

export function onRotate(canvas, rotate) {
  let lastPointer = null;
  canvas.addEventListener("pointerdown", (event) => {
    lastPointer = { x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!lastPointer) return;
    rotate((lastPointer.x - event.clientX) * DRAG_SPEED, (event.clientY - lastPointer.y) * DRAG_SPEED);
    lastPointer = { x: event.clientX, y: event.clientY };
  });
  ["pointerup", "pointercancel"].forEach((name) => canvas.addEventListener(name, () => { lastPointer = null; }));
  canvas.addEventListener("keydown", (event) => {
    const direction = KEYS[event.key];
    if (!direction) return;
    event.preventDefault();
    rotate(...direction.map((step) => step * KEY_STEP));
  });
}
