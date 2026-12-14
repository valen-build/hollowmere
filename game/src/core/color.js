// Colours as [r, g, b] triples: mixing for the sky's hours, shading for fish bellies and backs.

export function hexToRgb(hex) {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

export function mixRgb(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export function mixHex(a, b, t) {
  return mixRgb(hexToRgb(a), hexToRgb(b), t);
}

/** Darken toward black (factor < 1) or lighten toward white (factor > 1). */
export function shadeRgb(rgb, factor) {
  if (factor <= 1) return [rgb[0] * factor, rgb[1] * factor, rgb[2] * factor];
  const t = Math.min(1, factor - 1);
  return mixRgb(rgb, [255, 255, 255], t);
}

export function css(rgb, alpha = 1) {
  const r = Math.round(rgb[0]);
  const g = Math.round(rgb[1]);
  const b = Math.round(rgb[2]);
  return alpha >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
}

/** A hex colour shaded and returned as css. */
export function shadeHex(hex, factor, alpha = 1) {
  return css(shadeRgb(hexToRgb(hex), factor), alpha);
}

/** Desaturate toward a grey of the same brightness by t. */
export function greyRgb(rgb, t) {
  const y = rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11;
  return mixRgb(rgb, [y, y, y], t);
}
