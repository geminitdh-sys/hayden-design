import { useEffect, useRef } from "react";

type Props = { paused: boolean };

const palette = [
  [30, 104, 245], [0, 206, 237], [54, 228, 119],
  [237, 237, 48], [255, 141, 30], [250, 52, 38],
];

export default function AttentionHeatmap({ paused }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frozen = useRef(paused);
  const wake = useRef<() => void>(() => {});

  useEffect(() => { frozen.current = paused; wake.current(); }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    const context = canvas?.getContext("2d");
    if (!canvas || !parent || !context) return;

    let width = 0, height = 0, columns = 0, rows = 0;
    let density = new Float32Array(0);
    let pixels: ImageData;
    let kernel: { x: number; y: number; weight: number }[] = [];
    let active = false, visible = true, disposed = false;
    let x = 0, y = 0, previousX = 0, previousY = 0;
    let raf = 0, last = 0, energy = 0;

    // A small density grid blends overlapping fixations before color mapping.
    const stamp = (px: number, py: number, dose: number) => {
      const cx = Math.round(px / width * columns), cy = Math.round(py / height * rows);
      for (const point of kernel) {
        const col = cx + point.x, row = cy + point.y;
        if (col >= 0 && col < columns && row >= 0 && row < rows) {
          const index = row * columns + col;
          density[index] = Math.min(4, density[index] + point.weight * dose);
        }
      }
    };

    const clear = () => {
      active = false; energy = 0;
      density.fill(0);
      context.clearRect(0, 0, columns, rows);
      cancelAnimationFrame(raf); raf = 0;
    };

    const render = (now: number) => {
      raf = 0;
      if (disposed || frozen.current || !visible || document.hidden) return;
      const elapsed = (now - last) / 1000;
      if (elapsed < 1 / 30) { raf = requestAnimationFrame(render); return; }
      const delta = Math.min(elapsed, 0.08);
      last = now;
      const decay = Math.exp(-delta * 0.8);
      for (let i = 0; i < density.length; i++) density[i] *= decay;

      if (active) {
        const distance = Math.hypot(x - previousX, y - previousY);
        const steps = Math.max(1, Math.min(24, Math.ceil(distance / 12)));
        const dose = delta * 3.2 / steps;
        for (let step = 1; step <= steps; step++) {
          const t = step / steps;
          stamp(previousX + (x - previousX) * t, previousY + (y - previousY) * t, dose);
        }
        previousX = x; previousY = y;
      }

      energy = 0;
      for (let i = 0; i < density.length; i++) {
        const value = density[i];
        energy = Math.max(energy, value);
        const offset = i * 4;
        if (value < 0.012) { pixels.data[offset + 3] = 0; continue; }
        const heat = 1 - Math.exp(-value);
        const level = heat * (palette.length - 1);
        const lower = Math.min(palette.length - 2, Math.floor(level));
        const mix = level - lower;
        for (let channel = 0; channel < 3; channel++) {
          pixels.data[offset + channel] = palette[lower][channel] * (1 - mix) + palette[lower + 1][channel] * mix;
        }
        pixels.data[offset + 3] = Math.min(0.68, heat * 1.8) * 255;
      }
      context.putImageData(pixels, 0, 0);
      if (active || energy >= 0.012) raf = requestAnimationFrame(render);
    };

    const resume = () => {
      if (!raf && !disposed && !frozen.current && visible && !document.hidden && (active || energy > 0)) {
        last = performance.now(); raf = requestAnimationFrame(render);
      }
    };
    wake.current = resume;

    const resize = () => {
      clear();
      const bounds = parent.getBoundingClientRect();
      width = bounds.width; height = bounds.height;
      columns = Math.max(1, Math.min(320, Math.ceil(width / 6)));
      rows = Math.max(1, Math.min(180, Math.ceil(height / 6)));
      canvas.width = columns; canvas.height = rows;
      density = new Float32Array(columns * rows);
      pixels = context.createImageData(columns, rows);
      const sigmaX = 28 / Math.max(1, width) * columns;
      const sigmaY = 28 / Math.max(1, height) * rows;
      kernel = [];
      for (let ky = -Math.ceil(sigmaY * 3); ky <= Math.ceil(sigmaY * 3); ky++) {
        for (let kx = -Math.ceil(sigmaX * 3); kx <= Math.ceil(sigmaX * 3); kx++) {
          kernel.push({ x: kx, y: ky, weight: Math.exp(-0.5 * ((kx / sigmaX) ** 2 + (ky / sigmaY) ** 2)) });
        }
      }
    };

    const onPointer = (event: PointerEvent) => {
      if (event.pointerType === "touch" || frozen.current || !width || !height) return;
      const bounds = parent.getBoundingClientRect();
      x = event.clientX - bounds.left; y = event.clientY - bounds.top;
      if (!active) {
        previousX = x; previousY = y;
        stamp(x, y, 0.25);
      }
      active = true; resume();
    };
    const onLeave = () => { active = false; resume(); };
    const onVisibility = () => { if (document.hidden) clear(); };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(parent); resize();
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) clear();
    });
    observer.observe(parent);
    parent.addEventListener("pointermove", onPointer, { passive: true });
    parent.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      disposed = true; clear(); wake.current = () => {};
      observer.disconnect(); resizeObserver.disconnect();
      parent.removeEventListener("pointermove", onPointer);
      parent.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <canvas ref={canvasRef} className="attention-heatmap" aria-hidden="true" />;
}
