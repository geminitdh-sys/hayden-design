'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { DemoFrame } from './DemoFrame';
import { createFrost } from './frostTexture';
import { useCanvasSetup, type CanvasSurface } from './hooks/useCanvasSetup';
import { useDemoController, useDemoLoop } from './hooks/useDemoController';
import type { DemoProps } from './types';

type Phase = 'idle' | 'melting' | 'clearing' | 'revealed' | 'completed' | 'refreezing';
type Point = { x: number; y: number };
const ease = (t: number) => t * t * (3 - 2 * t);
const clamp = (t: number) => Math.max(0, Math.min(1, t));

function newCycle() {
  return {
    phase: 'idle' as Phase,
    time: 0,
    stroke: -1,
    pointer: null as number | null,
    last: null as Point | null,
    dirty: true,
    // A small occupancy grid counts each cleared cell only once, without a GPU readback.
    coverage: new Uint8Array(96 * 96),
    cleared: 0,
    mask: null as CanvasRenderingContext2D | null,
  };
}

type Cycle = ReturnType<typeof newCycle>;

function brush(cycle: Cycle, surface: CanvasSurface, point: Point) {
  const { width, height } = surface;
  const size = Math.min(width, height);
  const radius = size * .043;
  // Measure at the time of the stroke. A later resize must not invalidate it.
  const cellArea = (width * height) / (size * size * cycle.coverage.length);
  if (!cycle.mask) {
    const mask = document.createElement('canvas');
    mask.width = mask.height = 768;
    cycle.mask = mask.getContext('2d')!;
  }
  const mask = cycle.mask;
  mask.setTransform(mask.canvas.width / width, 0, 0, mask.canvas.height / height, 0, 0);
  const start = cycle.last ?? point;
  const dx = point.x - start.x;
  const dy = point.y - start.y;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (radius * .32)));
  for (let step = 1; step <= steps; step++) {
    const x = start.x + dx * step / steps;
    const y = start.y + dy * step / steps;
    const fade = mask.createRadialGradient(x, y, radius * .42, x, y, radius);
    fade.addColorStop(0, '#f0f8ff');
    fade.addColorStop(.5, 'rgba(225,244,255,.25)');
    fade.addColorStop(1, 'rgba(220,240,255,0)');
    mask.fillStyle = fade;
    mask.fillRect(x - radius, y - radius, radius * 2, radius * 2);

    const cx = x / width * 96;
    const cy = y / height * 96;
    const rx = radius * .7 / width * 96;
    const ry = radius * .7 / height * 96;
    for (let j = Math.max(0, Math.floor(cy - ry)); j <= Math.min(95, cy + ry); j++) {
      for (let i = Math.max(0, Math.floor(cx - rx)); i <= Math.min(95, cx + rx); i++) {
        const index = j * 96 + i;
        if (!cycle.coverage[index] && ((i - cx) / rx) ** 2 + ((j - cy) / ry) ** 2 <= 1) {
          cycle.coverage[index] = 1;
          cycle.cleared += cellArea;
        }
      }
    }
  }
  cycle.last = point;
  cycle.dirty = true;
}

function smile(cycle: Cycle, surface: CanvasSurface) {
  const { width, height } = surface;
  const size = Math.min(width, height);
  const stroke = cycle.time < .82 ? 0 : cycle.time < 1.64 ? 1 : 2;
  const t = ease(clamp((cycle.time - stroke * .82) / (stroke === 2 ? 1.3 : .6)));
  if (cycle.stroke !== stroke) {
    cycle.stroke = stroke;
    cycle.last = null;
  }
  const x = width / 2 + size * (stroke === 2 ? (t - .5) * .42 : (stroke - .5) * .215);
  const y = height / 2 + size * (stroke === 2 ? .045 + .48 * t * (1 - t) : -.13 + t * .085);
  if (cycle.last?.x === x && cycle.last.y === y) return;
  brush(cycle, surface, { x, y });
}

function drawIce(surface: CanvasSurface, texture: HTMLCanvasElement, cycle: Cycle) {
  const { ctx, width, height } = surface;
  const { phase, time, mask } = cycle;
  ctx.save();
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(texture, 0, 0, width, height);
  if (mask && phase !== 'refreezing') {
    // Offset the cold highlight just above the wet edge of a stroke.
    ctx.globalAlpha = .66;
    ctx.drawImage(mask.canvas, 0, -2.5, width, height);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = .92;
    ctx.drawImage(mask.canvas, 0, 0, width, height);
    ctx.globalAlpha = 1;
  }
  if (phase === 'clearing' || phase === 'refreezing') {
    ctx.globalCompositeOperation = 'destination-out';
    const amount = phase === 'clearing' ? ease(clamp(time / 1.25)) : 1 - ease(clamp(time / 1.85));
    // An elliptical soft front reaches all four corners even in a wide embedding.
    ctx.scale(width, height);
    const r = amount * 1.13;
    const gradient = ctx.createRadialGradient(.5, .5, Math.max(0, r - .42), .5, .5, r + .001);
    gradient.addColorStop(0, `rgba(0,0,0,${clamp(amount * 5)})`);
    gradient.addColorStop(1, 'transparent');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1, 1);
  }
  ctx.restore();
  cycle.dirty = false;
}

export function FrostVeilDemo({ className, defaultAutoPlay = true, showControls = true }: DemoProps) {
  const controller = useDemoController(defaultAutoPlay);
  const { canvasRef, surface } = useCanvasSetup();
  const texture = useRef<{ surface: CanvasSurface; image: HTMLCanvasElement } | null>(null);
  const cycle = useRef<Cycle>(newCycle());
  const [phase, setPhase] = useState<Phase>('idle');
  const [ready, setReady] = useState(false);

  function enter(next: Phase) {
    if (next === 'idle') cycle.current = newCycle();
    cycle.current.phase = next;
    cycle.current.time = 0;
    cycle.current.dirty = true;
    setPhase(next);
  }

  useEffect(() => { enter('idle'); }, [controller.resetVersion]);

  useDemoLoop(controller, (dt, auto) => {
    const target = surface.current;
    if (!target) return;
    if (texture.current?.surface !== target) {
      texture.current = { surface: target, image: createFrost(target) };
      cycle.current.dirty = true;
      setReady(true);
    }
    const state = cycle.current;
    if (auto || state.phase === 'clearing' || state.phase === 'completed' || state.phase === 'refreezing') {
      state.time += dt;
    }
    switch (state.phase) {
      case 'idle':
        if (state.time >= 2.4) enter('melting');
        break;
      case 'melting':
        if (auto && state.time <= 3) smile(state, target);
        if (state.cleared > .035 && (!auto || state.time > 3.65)) enter('clearing');
        break;
      case 'clearing':
        if (state.time >= 1.25) enter('revealed');
        break;
      case 'revealed':
        if (state.time >= 2.5) enter('completed');
        break;
      case 'completed':
        if (state.time >= 1.8) enter('refreezing');
        break;
      case 'refreezing':
        if (state.time >= 1.85) enter('idle');
        break;
    }
    const current = cycle.current;
    if (current.dirty || current.phase === 'clearing' || current.phase === 'refreezing') {
      drawIce(target, texture.current.image, current);
    }
  });

  function wipe(event: PointerEvent<HTMLCanvasElement>) {
    if (event.pointerId !== cycle.current.pointer || !surface.current || cycle.current.phase !== 'melting') return;
    const bounds = event.currentTarget.getBoundingClientRect();
    brush(cycle.current, surface.current, {
      x: clamp((event.clientX - bounds.left) / bounds.width) * surface.current.width,
      y: clamp((event.clientY - bounds.top) / bounds.height) * surface.current.height,
    });
  }

  const frozen = phase === 'idle' || phase === 'melting';
  const exposed = phase === 'revealed' || phase === 'completed';
  const done = phase === 'completed' || phase === 'refreezing';
  return (
    <DemoFrame controller={controller} className={className} showControls={showControls} label="冰箱 · 与冰交互">
      <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(ellipse_at_90%_-8%,#86b6d63b,transparent_50%),radial-gradient(ellipse_at_5%_35%,#354f67,#152333_62%,#0c141e)] px-[7%] pt-8 text-[#DCE8F5]">
        <div className={`relative w-full max-w-[440px] transition-[filter,opacity] duration-700 ease-out ${frozen ? 'opacity-60 blur-sm' : ''}`} aria-hidden={frozen}>
          <p className="flex items-center gap-2 text-xs tracking-widest text-[#c0d3e6]">
            <span className="size-1.5 rounded-full bg-[#c5e5ff] shadow-[0_0_9px_#9fceff]"/>
            当前烹饪
          </p>
          <h3 className="my-1.5 text-[clamp(23px,6.8cqw,32px)] font-semibold tracking-wide">周末牛排</h3>
          <p className="text-[clamp(11px,3.2cqw,14px)] text-[#cad9e8]">Friday Dinner V2（极致焦化/6人）</p>
          <div className="mt-5 mb-4 grid gap-2.5">
            <Ingredient herb={false} done={done} />
            <Ingredient herb done={done} />
          </div>
          <button type="button" disabled={phase !== 'revealed'} onClick={() => { controller.interact(); enter('completed'); }}
            className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-full border text-[clamp(11px,3.3cqw,14px)] font-medium transition duration-500 ease-out enabled:cursor-pointer enabled:hover:bg-white enabled:active:scale-95 ${done ? 'border-sky-100/20 bg-sky-100/10 text-[#DCE8F5]' : 'border-white/50 bg-[#DCE8F5] text-[#132132]'}`}>
            {done && (
              <svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="#C7ECFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 @max-[280px]:hidden">
                <path pathLength="1" strokeDasharray="1" className="transition-[stroke-dashoffset] duration-500 ease-out starting:[stroke-dashoffset:1]" d="M2 10l5 5L18 4"/>
              </svg>
            )}
            {done ? '食材交付完成 · 已同步至岛台与灶台' : '确认食材交付'}
          </button>
        </div>
      </div>
      <canvas ref={canvasRef} aria-label="按住划动擦除冰霜，或按回车唤醒" tabIndex={frozen ? 0 : -1} role="button"
        className={`absolute inset-0 h-full w-full outline-offset-[-5px] ${ready ? '' : 'bg-[#708799]'} ${exposed ? 'pointer-events-none invisible' : 'touch-none cursor-crosshair'}`}
        onPointerDown={event => {
          if (!frozen || !event.isPrimary || event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          if (phase === 'idle') enter('melting');
          cycle.current.pointer = event.pointerId;
          cycle.current.last = null;
          wipe(event);
        }}
        onPointerMove={wipe}
        onLostPointerCapture={() => { cycle.current.pointer = null; cycle.current.last = null; }}
        onKeyDown={event => {
          if (frozen && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            controller.interact();
            enter('clearing');
          }
        }}
      />
      <div aria-hidden="true" className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-4 text-[#f2f9ff] drop-shadow-[0_1px_8px_#26415f] transition duration-500 ease-out ${phase === 'idle' ? 'opacity-95' : 'scale-95 opacity-0'}`}>
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
          {Array.from({length: 6}, (_, i) => (
            <path key={i} transform={`rotate(${i * 60} 24 24)`} d="M24 3v21m-5-17 5 5 5-5m-10 7 5 5 5-5"/>
          ))}
        </svg>
        <span className="text-[15px] tracking-[.22em]">划三笔唤醒</span>
      </div>
    </DemoFrame>
  );
}

function Ingredient({ herb, done }: { herb: boolean; done: boolean }) {
  return (
    <div className="flex items-center gap-[clamp(7px,3cqw,14px)] rounded-2xl border border-white/15 border-t-white/30 bg-[linear-gradient(120deg,#d8ecff21,#b0d5f410_52%,#d0eaff15)] p-3 shadow-[inset_0_1px_4px_#ffffff10,0_6px_18px_#050f1b20]">
      <svg aria-hidden="true" className={`size-[clamp(34px,11cqw,46px)] shrink-0 rounded-xl border border-white/10 p-1.5 shadow-inner @max-[270px]:hidden ${herb ? 'bg-[#203b35]/60 text-[#c1e3bd]' : 'bg-[#4e3036]/60 text-[#ffc1b3]'}`} viewBox="0 0 36 36" fill="currentColor" fillOpacity=".15" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        {herb ? <path d="M6 32 27 6m-8 10c0-7 4-11 11-14-1 8-5 11-11 14Zm-6 7C10 18 11 12 15 7c1 4 1 9-2 16Zm1-1c4-5 9-6 16-6-4 5-10 7-16 6Zm-6 7C4 25 4 20 5 16c3 3 4 7 3 13Zm2-1c6-3 12-3 15-1-6 3-11 4-15 1Z"/> : (
          <>
            <path d="M7 10c8-7 25-5 25 5 0 6-7 6-10 9-6 5-13 5-17 0-3-4-2-10 2-14ZM4 21v4c2 7 12 8 19 2 3-3 9-3 9-9v-3M7 20c-2-9 12-13 17-9 5 5-3 6-7 10-4 4-9 3-10-1Z"/>
            <ellipse cx="14" cy="17" rx="3" ry="2.4"/>
          </>
        )}
      </svg>
      <div key={herb && done ? 'rosemary' : 'original'} className="flex-1 transition duration-300 ease-out starting:translate-y-1 starting:opacity-0">
        <p className="text-[clamp(14px,4.1cqw,18px)] font-medium">{herb ? (done ? '迷迭香 4 g' : '百里香不足') : '熟成肋眼 900 g'}</p>
        <p className="mt-1 text-[clamp(11px,3cqw,13px)] text-[#b6c7d9]">{herb ? (done ? '已替代百里香' : '建议使用迷迭香 4 g 替代') : '冷藏 B1 区 · 0°C-2°C'}</p>
      </div>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke={herb && !done ? '#E6B87A' : 'currentColor'} strokeWidth="1.4" strokeLinecap="round">
        <circle cx="10" cy="10" r="8.5"/>
        <path d={herb && !done ? 'M10 6v5m0 3v.1' : 'm6 10 2.5 2.5 5.5-5.5'}/>
      </svg>
    </div>
  );
}

export default FrostVeilDemo;
