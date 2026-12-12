export const clamp = (x: number, max: number) => Math.min(max, Math.max(0, x));

/** Shared proportions for the edge, its hit areas, and the two scales. */
export const modeX = (mode: number) => 0.06 + (mode + 0.5) * 0.18;
export const heatY = (step: number) => 0.65 - step * 0.11;

// Let the wave travel slightly beyond the end ticks until the finger is lifted.
export function pointerPosition(position: number, length: number, scale: (step: number) => number) {
  const steps = (position - scale(0)) / (scale(1) - scale(0));
  return clamp(steps + 0.4, length - 0.2) - 0.4;
}

export function spring(initial: number) {
  let speed = 0;
  let value = initial;
  // Exact solution of a damped spring. Dragging feels the same at 30 and 120 Hz.
  return (goal: number, dt: number) => {
    const offset = value - goal;
    if (Math.abs(offset) + Math.abs(speed) < 0.001) {
      speed = 0;
      value = goal;
      return value;
    }
    const decay = Math.exp(-20 * dt);
    const c = Math.cos(12 * dt);
    const s = Math.sin(12 * dt) / 12;
    value = goal + decay * (offset * c + (speed + 20 * offset) * s);
    speed = decay * (speed * c - (544 * offset + 20 * speed) * s);
    return value;
  };
}

// Use CSS pixels, not a stretched SVG viewBox, so the corner stays circular in wide cards.
export function edgePath(w: number, h: number, mode: number, heat: number, vertical: number) {
  const u = Math.min(w / 400, h / 480);
  const right = w - 22 * u;
  const bottom = h - 22 * u;
  const radius = 51 * u;
  const x = modeX(mode) * w;
  const y = heatY(heat) * h;
  const width = Math.min(36 * u, x, right - radius - x);
  const neck = width * 0.36;
  const crest = bottom - 22 * u * (1 - vertical);
  const dip = right - 22 * u * vertical;
  const path = [
    `M -1 ${bottom} H ${x - width}`,
    `C ${x - neck} ${bottom}, ${x - neck} ${crest}, ${x} ${crest}`,
    `S ${x + neck} ${bottom}, ${x + width} ${bottom}`,
    `H ${right - radius} A ${radius} ${radius} 0 0 0 ${right} ${bottom - radius}`,
    `V ${y + 35 * u}`,
    `C ${right} ${y + 12 * u}, ${dip} ${y + 12 * u}, ${dip} ${y}`,
    `S ${right} ${y - 12 * u}, ${right} ${y - 35 * u} V -1`,
  ].join(' ');
  return { path, x, y, crest, dip };
}
