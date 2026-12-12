'use client';

import { useEffect, useId, useRef, useState, type PointerEvent } from 'react';
import { createAromaSmoke } from './aromaSmoke';
import { DemoFrame } from './DemoFrame';
import { useCanvasSetup } from './hooks/useCanvasSetup';
import { useDemoController, useDemoLoop } from './hooks/useDemoController';
import type { DemoProps } from './types';

type Mode = 'aroma' | 'exhaust';
const duration = { aroma: 5, exhaust: 12 };

function Hood({ exhaust }: { exhaust: boolean }) {
  const id = useId();
  const paint = (name: string) => `url(#${id}-${name})`;
  return (
    <svg aria-hidden="true" viewBox="0 0 330 168" preserveAspectRatio="none"
      className="pointer-events-none absolute top-0 left-1/2 h-[35%] w-[min(84%,480px)] -translate-x-1/2 overflow-visible">
      <defs>
        <linearGradient id={`${id}-metal`}>
          <stop stopColor="#494744" />
          <stop offset=".015" stopColor="#232324" />
          <stop offset=".075" stopColor="#101011" />
          <stop offset=".19" stopColor="#39393a" />
          <stop offset=".32" stopColor="#1a1a1b" />
          <stop offset=".55" stopColor="#080809" />
          <stop offset=".77" stopColor="#151517" />
          <stop offset=".87" stopColor="#383738" />
          <stop offset=".95" stopColor="#171718" />
          <stop offset=".99" stopColor="#29292b" />
          <stop offset="1" stopColor="#676360" />
        </linearGradient>
        <linearGradient id={`${id}-shade`} x2="0" y2="1">
          <stop stopColor="#000" stopOpacity=".1" />
          <stop offset=".7" stopColor="#000" stopOpacity=".16" />
          <stop offset="1" stopColor="#000" stopOpacity=".85" />
        </linearGradient>
        <radialGradient id={`${id}-underside`}>
          <stop stopColor="#080707" />
          <stop offset=".57" stopColor="#211910" />
          <stop offset=".69" stopColor="#715333" />
          <stop offset=".74" stopColor="#d0a872" />
          <stop offset=".82" stopColor="#423425" />
          <stop offset="1" stopColor="#090808" />
        </radialGradient>
        <filter id={`${id}-glow`} x="-40%" y="-180%" width="180%" height="460%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
      </defs>
      <path d="M128 -2h74v66h-74z" fill={paint('metal')} />
      <path d="M128 -2h74v66h-74z" fill={paint('shade')} />
      <path d="M16 132V66C16 50 314 50 314 66v66Z" fill={paint('metal')} />
      <path d="M16 132V66C16 50 314 50 314 66v66Z" fill={paint('shade')} />
      <path d="M16 66C16 50 314 50 314 66" fill="none" stroke="#fff" strokeOpacity=".25" />
      <path d="M16 69C16 52 314 52 314 69" fill="none" stroke="#000" strokeOpacity=".62" />
      <g fill="#f8eee0">
        <circle cx="151" cy="83" r="1.65" />
        <circle cx="160" cy="83" r="1.65" />
        <circle cx="169" cy="83" r="1.65" opacity={exhaust ? 1 : 0.25} className="transition-opacity duration-500" />
        <circle cx="178" cy="83" r="1.65" opacity={exhaust ? 1 : 0.25} className="transition-opacity duration-500" />
      </g>
      <ellipse cx="165" cy="132" rx="149" ry="27" fill={paint('underside')} stroke="#373432" />
      <ellipse cx="165" cy="132" rx="143" ry="24.5" stroke={paint('metal')} fill="none" />
      {[68, 78, 88, 98].map(radius => (
        <ellipse key={radius} cx="165" cy="132" rx={radius} ry={radius * 0.17} stroke="#080604" strokeWidth="1" fill="none" />
      ))}
      <ellipse cx="165" cy="132" rx="114" ry="20" stroke="#ffbf69" strokeWidth="8" filter={paint('glow')} fill="none" />
      <ellipse cx="165" cy="132" rx="114" ry="20" stroke="#ffe2ac" strokeWidth="5" fill="none" />
      <ellipse cx="165" cy="132" rx="114" ry="20" stroke="#fffdf3" strokeWidth="3.3" fill="none" />
    </svg>
  );
}

function AirflowIcon({ exhaust }: { exhaust: boolean }) {
  return (
    <svg aria-hidden="true" width="35" height="24" viewBox="0 0 35 24" fill="none" stroke="currentColor"
      strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"
      className={`w-[min(12cqw,35px)] transition-colors duration-500 ${exhaust ? 'text-[#E85D4A]' : 'text-[#8ed7ac]'}`}>
      <circle cx="11.5" cy="12" r="1.8" />
      {[0, 90, 180, 270].map(angle => (
        <path key={angle} d="M10 10.8C5 6 9 1.7 14 3.2c2 .8 2 3-.2 4.2L12.5 10" transform={`rotate(${angle} 11.5 12)`} />
      ))}
      <path d="M29 5v14m-4-4 4 4 4-4" className={`origin-[29px_12px] transition-transform duration-500 ease-in-out ${exhaust ? 'rotate-180' : ''}`} />
    </svg>
  );
}

export function AromaFieldDemo({ className, defaultAutoPlay = true, showControls = true }: DemoProps) {
  const controller = useDemoController(defaultAutoPlay);
  const { canvasRef, surface } = useCanvasSetup();
  const smoke = useRef<ReturnType<typeof createAromaSmoke> | null>(null);
  const progress = useRef<HTMLDivElement>(null);
  const timer = useRef({ mode: 'aroma' as Mode, remaining: duration.aroma, fill: 1, manual: false });
  const start = useRef<{ id: number; x: number; y: number; time: number } | null>(null);
  const [mode, setMode] = useState<Mode>('aroma');
  const [seconds, setSeconds] = useState(duration.aroma);
  const exhaust = mode === 'exhaust';

  function choose(next: Mode, manual = false) {
    timer.current = { mode: next, remaining: duration[next], fill: timer.current.fill, manual };
    setMode(next);
    setSeconds(duration[next]);
  }

  useEffect(() => {
    choose('aroma');
    start.current = null;
    smoke.current = null;
  }, [controller.resetVersion]);

  useDemoLoop(controller, (dt, automatic) => {
    const clock = timer.current;
    // Pausing a demo freezes its countdown. A deliberate gesture starts a new one.
    if (automatic) clock.manual = false;
    if (automatic || clock.manual) clock.remaining = Math.max(0, clock.remaining - dt);
    if (!clock.remaining && automatic) choose(clock.mode === 'aroma' ? 'exhaust' : 'aroma');
    else if (seconds !== Math.ceil(clock.remaining)) setSeconds(Math.ceil(clock.remaining));

    if (progress.current) {
      const fraction = clock.remaining / duration[clock.mode];
      clock.fill += (fraction - clock.fill) * (1 - Math.exp(-dt * 12));
      progress.current.style.transform = `scaleX(${clock.fill})`;
    }
    if (!surface.current) return;
    smoke.current ??= createAromaSmoke();
    smoke.current(surface.current, dt, timer.current.mode === 'exhaust');
  });

  function press(event: PointerEvent<HTMLCanvasElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    start.current = { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp };
  }

  function swipe(event: PointerEvent<HTMLCanvasElement>) {
    const origin = start.current;
    if (!origin || origin.id !== event.pointerId) return;
    const dx = Math.abs(event.clientX - origin.x);
    const dy = origin.y - event.clientY;
    const elapsed = Math.max(1, event.timeStamp - origin.time);
    if (dx > 26 && dx > Math.abs(dy) * 1.3 && dx / elapsed > 0.33) choose('exhaust', true);
    else if (dy > 20 && dy > dx * 1.2) choose('aroma', true);
    else {
      // Sample again after a slow horizontal drift so a subsequent flick counts.
      if (elapsed > 160 && dx > Math.abs(dy)) {
        start.current = { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp };
      }
      return;
    }
    start.current = null;
  }

  return (
    <DemoFrame controller={controller} className={className} showControls={showControls} label="油烟机 · 与空气交互">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_57%_at_50%_36%,#382b1e,#171411_60%,#0a0a0b)]">
        <div className={`absolute inset-0 bg-[radial-gradient(ellipse_46%_60%_at_56%_55%,#993c21aa,transparent)] transition-opacity duration-700 ease-out ${exhaust ? 'opacity-100' : 'opacity-0'}`} />
        <Hood exhaust={exhaust} />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_40%_20%_at_50%_33%,#ffca7942,transparent),conic-gradient(from_150deg_at_50%_-15%,transparent,#ffda9621_30deg,transparent_60deg)]" />
        <canvas ref={canvasRef} className="absolute inset-0 size-full cursor-grab touch-none active:cursor-grabbing"
          aria-label="向上轻推留香，左右快挥强排" onPointerDown={press} onPointerMove={swipe}
          onLostPointerCapture={() => { start.current = null; }} />

        <div className="pointer-events-none absolute top-[60%] left-[5%] w-[min(90%,clamp(160px,47cqw,212px))] -translate-y-1/2 rounded-2xl border border-white/15 bg-[#141312]/65 p-[clamp(12px,3.6cqw,18px)] shadow-xl backdrop-blur-lg">
          <div className="grid grid-cols-[1fr_auto] items-center gap-x-1">
            <div className="col-span-2 flex items-center gap-2 text-[11px] tracking-wider text-white/70">
              <span className={`size-1.5 rounded-full transition-colors duration-500 ${exhaust ? 'bg-[#E85D4A]' : 'bg-[#E6B87A]'}`} />
              {exhaust ? '调料瓶已识别' : '正在识别香气'}
            </div>
            <div key={mode} className="mt-2 text-[clamp(16px,5cqw,23px)] font-medium whitespace-nowrap transition duration-500 ease-out starting:translate-y-1 starting:opacity-0">
              {exhaust ? '辣椒已加入' : '留香模式'}
            </div>
            <div className="mt-2"><AirflowIcon exhaust={exhaust} /></div>
            <div className="col-span-2 mt-1 text-[12px] text-white/80">{exhaust ? '辛辣扩散较强' : '焦香·黑胡椒'}</div>
          </div>
          <div className="mt-3 flex items-center gap-3 text-[11px] text-white/75 tabular-nums">
            <div className="h-[2px] flex-1 overflow-hidden rounded-full bg-white/15">
              <div ref={progress} className={`h-full origin-left transition-colors duration-500 ${exhaust ? 'bg-[#E85D4A]' : 'bg-[#E6B87A]'}`} />
            </div>
            <span>{seconds} s</span>
          </div>
          <div aria-hidden={!exhaust} className={`grid transition-[grid-template-rows] duration-500 ease-out ${exhaust ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
            <div className={`min-h-0 transition-opacity duration-200 ease-out ${exhaust ? 'opacity-100 delay-200' : 'opacity-0'}`}>
              <p className="pt-2 pb-0.5 text-[11px] leading-5 text-[#ffb4a7]">风量 +1 · 持续 12 秒</p>
            </div>
          </div>
        </div>

        <div role="group" aria-label="风量模式"
          className="absolute bottom-[6%] left-1/2 flex -translate-x-1/2 rounded-full border border-white/15 bg-black/40 p-1 text-[13px] backdrop-blur-xl">
          {(['aroma', 'exhaust'] as const).map(option => (
            <button key={option} type="button" aria-pressed={option === mode} onClick={() => {
              controller.interact();
              choose(option, true);
            }} className={`h-9 cursor-pointer rounded-full border px-[clamp(12px,5cqw,24px)] whitespace-nowrap transition duration-500 ease-out hover:text-white active:scale-95
              ${option !== mode ? 'border-transparent text-white/65' : exhaust ? 'border-[#e85d4a]/35 bg-[#e85d4a]/20 text-[#ffaf9b]' : 'border-[#e6b87a]/35 bg-[#e6b87a]/20 text-[#f5d29f]'}`}>
              {option === 'aroma' ? '留香模式' : '强排模式'}
            </button>
          ))}
        </div>
      </div>
    </DemoFrame>
  );
}

export default AromaFieldDemo;
