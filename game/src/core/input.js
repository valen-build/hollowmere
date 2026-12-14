// Keyboard and mouse, read once a frame. The main button is the left mouse button or Space: hold
// to charge a cast, tap to strike, hold to reel. Other keys arrive as one-frame hits.

export function createInput(canvas, toLogical) {
  const state = { mouse: { x: 0, y: 0 }, down: false, pressed: false, released: false, hits: [], clicks: [], held: new Set() };
  const press = () => {
    if (!state.down) state.pressed = true;
    state.down = true;
  };
  const release = () => {
    if (state.down) state.released = true;
    state.down = false;
  };
  canvas.addEventListener('mousemove', (event) => {
    state.mouse = toLogical(event.clientX, event.clientY);
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    state.mouse = toLogical(event.clientX, event.clientY);
    state.clicks.push({ ...state.mouse });
    press();
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) release();
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key === ' ' || event.code === 'Space') {
      event.preventDefault();
      if (!event.repeat) press();
      return;
    }
    if (!event.repeat) state.hits.push(key);
    state.held.add(key);
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    if (key === ' ' || event.code === 'Space') release();
    state.held.delete(key);
  });
  window.addEventListener('blur', () => {
    release();
    state.held.clear();
  });
  return {
    /** This frame's input; one-frame flags reset after the read. */
    frame() {
      const snap = { mouse: state.mouse, down: state.down, pressed: state.pressed, released: state.released, hits: state.hits, clicks: state.clicks, retrieve: state.held.has('r') };
      state.pressed = false;
      state.released = false;
      state.hits = [];
      state.clicks = [];
      return snap;
    },
  };
}
