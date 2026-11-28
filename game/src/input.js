// Keyboard and mouse input for Tom's Thanksgiving Breakout.
// Keys are tracked as held + just-pressed (edge) sets; the mouse reports
// clicks in canvas coordinates so title and end-screen buttons are clickable.
// The game never reads input outside these two objects.
export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };

  const KEYMAP = {
    ArrowUp: 'jump', KeyW: 'jump', Space: 'jump',
    ArrowDown: 'duck', KeyS: 'duck',
    ArrowRight: 'sprint', KeyD: 'sprint', ShiftLeft: 'sprint', ShiftRight: 'sprint',
    ArrowLeft: 'slow', KeyA: 'slow',
    Enter: 'confirm', KeyR: 'restart', KeyM: 'mute', KeyP: 'pause', Escape: 'pause',
  };

  function onKeyDown(event) {
    const action = KEYMAP[event.code];
    if (!action) return;
    event.preventDefault();
    if (!held.has(action)) pressed.add(action);
    held.add(action);
  }
  function onKeyUp(event) {
    const action = KEYMAP[event.code];
    if (action) held.delete(action);
  }
  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  }
  function onMouseDown(event) {
    onMouseMove(event);
    mouse.clicked = true;
    mouse.clickX = mouse.x;
    mouse.clickY = mouse.y;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    held,
    pressed,
    mouse,
    isDown(action) { return held.has(action); },
    wasPressed(action) { return pressed.has(action); },
    // A click inside a rectangle (canvas coordinates). Consumes the click.
    clickedIn(x, y, w, h) {
      if (!mouse.clicked) return false;
      const hit = mouse.clickX >= x && mouse.clickX <= x + w && mouse.clickY >= y && mouse.clickY <= y + h;
      if (hit) mouse.clicked = false;
      return hit;
    },
    // Called at the end of every fixed step so edges last exactly one step.
    endStep() {
      pressed.clear();
      mouse.clicked = false;
    },
  };
}
