'use client';

import type { CanvasSurface } from './hooks/useCanvasSetup';

const smooth = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const tau = Math.PI * 2;

// Bake translucent, curled smoke sprites once. All of the noise sampling
// happens here, leaving the frame loop with only transforms and compositing.
function smokeSprite(random: () => number) {
  const size = 160;
  const stencil = document.createElement('canvas');
  stencil.width = stencil.height = size;
  const ctx = stencil.getContext('2d')!;
  const pixels = ctx.createImageData(size, size);
  const values = Float32Array.from({ length: 128 * 128 }, () => random() * 2 - 1);
  const sample = (x: number, y: number) => values[(x & 127) + (y & 127) * 128];
  function noise(x: number, y: number) {
    const u = Math.floor(x);
    const v = Math.floor(y);
    const t = smooth(x - u);
    return mix(
      mix(sample(u, v), sample(u + 1, v), t),
      mix(sample(u, v + 1), sample(u + 1, v + 1), t),
      smooth(y - v),
    );
  }
  for (let i = 0; i < size * size; i++) {
    const x = (i % size) / size * 2 - 1;
    const y = Math.floor(i / size) / size * 2 - 1;
    const edge = 1 - x * x - y * y;
    if (edge <= 0) continue;
    const curl = edge * edge * 1.55;
    const u = 4 * (x * Math.cos(curl) - y * Math.sin(curl));
    const v = 4 * (x * Math.sin(curl) + y * Math.cos(curl));
    const warp = noise(u * 0.7, v * 0.7) + 0.25 * noise(u * 2, v * 2);
    const f = noise(u + warp, v + warp) + 0.24 * noise(u * 4, v * 4) + 0.08 * noise(u * 10, v * 10);
    const density = Math.max(0, 1 - Math.abs(f + y * 0.8));
    pixels.data[i * 4 + 3] = 255 * edge ** 2 * density ** 3;
  }
  ctx.putImageData(pixels, 0, 0);
  return stencil;
}

export function createAromaSmoke() {
  let seed = 901;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const sprites = Array.from({ length: 3 }, () => smokeSprite(random));
  const particles = Array.from({ length: 108 }, (_, i) => ({
    phase: i / 108,
    speed: 0.8 + random() * 0.5,
    angle: random() * tau,
    drift: random() * 2 - 1,
    size: 0.25 + random() * 0.45,
    sprite: sprites[i % sprites.length],
  }));
  let time = 0;
  let pull = 0;

  return function draw({ ctx, width, height }: CanvasSurface, dt: number, exhaust: boolean) {
    pull += (Number(exhaust) - pull) * (1 - Math.exp(-dt * 4));
    time += dt * (0.19 + 0.28 * pull);
    const scale = Math.min(width, height * 1.22);
    const intake = height * 0.275;
    ctx.clearRect(0, 0, width, height);

    // Floating particles expand as they cool, or converge and spiral toward
    // the intake. The same particles survive changes of direction and speed.
    for (const p of particles) {
      const t = (time * p.speed + p.phase) % 1;
      const rise = mix(t * (1.3 - 0.3 * t), t * (0.5 + 0.5 * t), pull);
      const swirl = p.angle + time * 2 + rise * (3.6 + pull * 12);
      const spread = mix(0.05 + rise * 0.11, 0.17 * (1 - rise), pull);
      const drift = spread * (p.drift + 0.38 * Math.sin(swirl));
      const gust = Math.sin(rise * Math.PI) * (0.13 + Math.sin(time * 3 - rise * 7) * 0.06);
      const x = width / 2 + scale * (drift + gust * (1 - 0.64 * pull) + 0.12 * (1 - rise));
      const y = mix(height * 1.06, intake, rise);
      const radius = scale * p.size * mix(0.42 + rise * 0.45, 0.8 - rise * 0.36, pull);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(p.angle + p.drift * time * 2);
      ctx.globalAlpha = Math.min(1, t * 6, (1 - t) * 10) * 0.115;
      ctx.drawImage(p.sprite, -radius / 2, -radius / 2, radius, radius);
      ctx.restore();
    }

    // A few sheets of fine streamlines trace the updraft through the cloud.
    // Nearby strands share a phase and fold together around the same eddies.
    ctx.lineWidth = 0.8;
    for (let sheet = 0; sheet < 3; sheet++) {
      for (let strand = -7; strand <= 7; strand++) {
        ctx.globalAlpha = (8 - Math.abs(strand)) * 0.012;
        ctx.beginPath();
        let x = width / 2;
        let y = height;
        for (let i = 0; i <= 24; i++) {
          const t = i / 24;
          const phase = sheet * 2 + strand * 0.062;
          const eddy = Math.sin(14 * t - time * 5 + phase) + 0.48 * Math.cos(19 * t - time * 7 + phase);
          const spread = mix(0.035 + t * 0.055, 0.12 * (1 - t), pull);
          const sway = 0.11 * (1 - t) + (0.15 - 0.1 * pull) * Math.sin(t * Math.PI);
          const nextX = width / 2 + scale * (sway + spread * (eddy + strand * 0.09));
          const nextY = mix(height, intake, t);
          if (!i) ctx.moveTo(nextX, nextY);
          else ctx.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
          x = nextX;
          y = nextY;
        }
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // Tint the full cloud together so overlapping wisps stay translucent.
    ctx.globalCompositeOperation = 'source-in';
    const color = ctx.createLinearGradient(0, intake, 0, height);
    color.addColorStop(0, 'transparent');
    color.addColorStop(0.10, `rgb(255 ${225 - 80 * pull} ${177 - 92 * pull})`);
    color.addColorStop(0.28, `rgb(248 ${193 - 92 * pull} ${123 - 60 * pull})`);
    color.addColorStop(0.73, `rgb(221 ${166 - 86 * pull} ${92 - 42 * pull})`);
    color.addColorStop(1, 'transparent');
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'source-over';

    ctx.fillStyle = `rgb(255 ${218 - 109 * pull} ${162 - 94 * pull})`;
    for (const p of particles) {
      const t = (p.phase + time * p.speed * 0.7) % 1;
      const radius = mix(0.32, 0.45 * (1 - t), pull);
      const x = width / 2 + scale * radius * (p.drift + 0.22 * Math.sin(time * 5 + p.angle + t * 7));
      ctx.globalAlpha = (0.6 + 0.38 * Math.sin(time * 12 + p.angle)) * Math.sin(Math.PI * t);
      ctx.beginPath();
      ctx.arc(x, mix(height, intake, t * (1.2 - 0.2 * t)), 1.85 * p.size, 0, tau);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
}
