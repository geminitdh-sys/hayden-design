'use client';

import { useEffect, useRef } from 'react';

export interface CanvasSurface {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  dpr: number;
}

/** The parent defines the size. All drawing and input use CSS pixels. */
export function useCanvasSetup() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const surface = useRef<CanvasSurface | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !parent || !ctx) return;
    let resolution: MediaQueryList | undefined;

    const resize = () => {
      const width = parent.clientWidth;
      const height = parent.clientHeight;
      const dpr = window.devicePixelRatio || 1;
      const previous = surface.current;
      if (!width || !height || (previous?.width === width && previous.height === height && previous.dpr === dpr)) return;

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      surface.current = { ctx, width, height, dpr };

      // Re-arm the query when zooming or moving between monitors.
      if (previous?.dpr !== dpr) {
        resolution?.removeEventListener('change', resize);
        resolution = window.matchMedia(`(resolution: ${dpr}dppx)`);
        resolution.addEventListener('change', resize);
      }
    };

    const observer = new ResizeObserver(resize);
    observer.observe(parent);
    resize();
    return () => {
      observer.disconnect();
      resolution?.removeEventListener('change', resize);
      surface.current = null;
    };
  }, []);

  return { canvasRef, surface };
}
