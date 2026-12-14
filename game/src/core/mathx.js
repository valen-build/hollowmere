// Small number helpers shared by the rules and the renderers.

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** 0 below `edge0`, 1 above `edge1`, a smooth S between. */
export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function easeOutCubic(t) {
  const u = 1 - clamp(t, 0, 1);
  return 1 - u * u * u;
}

/** Moves `value` toward `target` by at most `rate * dt`. */
export function approach(value, target, rate, dt) {
  const step = rate * dt;
  if (value < target) return Math.min(target, value + step);
  return Math.max(target, value - step);
}

/** A point on the quadratic Bezier p0 -> c -> p1 at t. */
export function quadPoint(p0, c, p1, t) {
  const u = 1 - t;
  return { x: u * u * p0.x + 2 * u * t * c.x + t * t * p1.x, y: u * u * p0.y + 2 * u * t * c.y + t * t * p1.y };
}
