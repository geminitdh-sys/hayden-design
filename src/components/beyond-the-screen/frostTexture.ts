import type { CanvasSurface } from './hooks/useCanvasSetup';

/** Build once per backing size. Grain, clouds and fern crystals have different scales. */
export function createFrost({ ctx, width, height }: CanvasSurface) {
  const texture = document.createElement('canvas');
  const w = texture.width = ctx.canvas.width;
  const h = texture.height = ctx.canvas.height;
  const ice = texture.getContext('2d')!;
  const size = Math.min(width, height);
  let seed = 1768;
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

  const pixels = ice.createImageData(w, h);
  for (let y = 0, i = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const edge = Math.min(u, v, 1 - u, 1 - v);
      const rim = 65 / (1 + 82 * edge) + 38 * (1 - 2 * edge) ** 4;
      const light = 45 + rim + 48 * (1 - v) + 19 * (1 - u) + (random() - .5) * (21 + rim * .38);
      pixels.data[i++] = light * .92;
      pixels.data[i++] = light + 13;
      pixels.data[i++] = light + 34;
      pixels.data[i++] = 255;
    }
  }
  ice.putImageData(pixels, 0, 0);

  // Upscaled layers of noise produce cloudy, uneven patches under the crystals.
  const noise = document.createElement('canvas');
  const layer = noise.getContext('2d')!;
  ice.globalCompositeOperation = 'soft-light';
  for (const scale of [6, 13, 28, 56, 110, 220]) {
    noise.width = Math.ceil(scale * width / size);
    noise.height = Math.ceil(scale * height / size);
    const patch = layer.createImageData(noise.width, noise.height);
    for (let i = 0; i < patch.data.length; i += 4) {
      const shade = random() * 255;
      patch.data[i] = patch.data[i + 1] = patch.data[i + 2] = shade;
      patch.data[i + 3] = 255;
    }
    layer.putImageData(patch, 0, 0);
    ice.globalAlpha = scale < 20 ? .27 : .16;
    ice.drawImage(noise, 0, 0, w, h);
  }

  ice.setTransform(w / width, 0, 0, h / height, 0, 0);
  ice.globalCompositeOperation = 'screen';
  ice.strokeStyle = '#dce8f5';
  ice.fillStyle = '#f3fbff';
  function branch(x: number, y: number, angle: number, length: number, depth: number) {
    const dx = Math.cos(angle) * length;
    const dy = Math.sin(angle) * length;
    ice.moveTo(x, y);
    ice.lineTo(x + dx, y + dy);
    if (!depth || length < 2) return;
    const steps = depth === 2 ? 13 : 6;
    const fork = .56 + random() * .52;
    for (let i = 1; i < steps; i++) {
      const t = (i + random() * .5) / steps;
      const arm = length * (.17 + random() * .32) * (1 - t);
      branch(x + t * dx, y + t * dy, angle + fork, arm, depth - 1);
      branch(x + t * dx, y + t * dy, angle - fork, arm * (.5 + random()), depth - 1);
    }
  }
  for (let i = 0; i < 160; i++) {
    const side = i % 4;
    const x = side === 0 ? 0 : side === 2 ? width : random() * width;
    const y = side === 1 ? 0 : side === 3 ? height : random() * height;
    const direction = side * Math.PI / 2 + (random() - .5) * 2.4;
    const length = size * (.04 + random() ** 3 * .31);
    ice.lineWidth = .35 + random() * .6;
    ice.globalAlpha = .12 + random() * .48;
    ice.beginPath();
    branch(x, y, direction, length, 2);
    ice.stroke();
  }

  for (let i = 0; i < 6200; i++) {
    const x = random() * width;
    const y = random() * height;
    const edge = Math.min(x, y, width - x, height - y) / size;
    const radius = (.15 + random() ** 4 * 1.25) * (1.5 - edge * 2);
    ice.globalAlpha = random() * .78;
    ice.fillRect(x, y, radius, radius * .8);
  }
  return texture;
}
