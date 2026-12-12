'use client';

import { useEffect, useId, useRef, useState, type PointerEvent } from 'react';
import { DemoFrame } from './DemoFrame';
import { useDemoController, useDemoLoop } from './hooks/useDemoController';
import { clamp, edgePath, heatY, modeX, pointerPosition, spring } from './thermalArc';
import type { DemoProps } from './types';

const modes = [
  ['解冻', '低温解冻', '缓慢回温，保留肉质鲜嫩'],
  ['煎烤', '高温煎烤', '锁住肉汁，煎出焦香外壳'],
  ['淋洗', '持续淋洗', '保持肉质多汁，风味更浓郁'],
  ['烘烤', '均匀烘烤', '热力渗透，让内外均匀受热'],
];
const effects = [
  '保持当前的焦化程度', '让表面微微上色', '让焦香逐渐浓郁',
  '让表层更酥脆，焦香更明显', '生成更厚重的美拉德焦化外壳',
];
type Axis = 'mode' | 'heat';
const initial = { axis: 'mode' as Axis, mode: 2, heat: 0 };
const tour: [Axis, number, number][] = [
  ['mode', 2, 2.6], ['mode', 3, 1.8], ['mode', 2, 1.6], ['mode', 1, 1.8],
  ['mode', 0, 1.8], ['mode', 1, 2], ['heat', 0, 1.2], ['heat', 1, 1.2],
  ['heat', 2, 1.2], ['heat', 3, 1.2], ['heat', 4, 2.8],
];

function Burner({ id, intensity }: { id: string; intensity: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 200 200" fill="none"
      className="absolute left-1/2 -translate-x-1/2 top-[10%] h-[40%] w-[78%] @max-[260px]:h-[32%]">
      <defs>
        <radialGradient id={id + 'face'}>
          <stop stopColor="#3b2117" />
          <stop offset=".52" stopColor="#1a1717" />
          <stop offset=".84" stopColor="#121214" />
          <stop offset="1" stopColor="#09090a" />
        </radialGradient>
        <linearGradient id={id + 'rim'} x2=".4" y2="1">
          <stop stopColor="#515155" />
          <stop offset=".4" stopColor="#242427" />
          <stop offset=".85" stopColor="#090909" />
          <stop offset="1" stopColor="#383835" />
        </linearGradient>
        <linearGradient id={id + 'flame'} x2=".25" y2="1">
          <stop stopColor="#ffe3ab" />
          <stop offset=".45" stopColor="#ff994a" />
          <stop offset="1" stopColor="#ff641c" />
        </linearGradient>
        <filter id={id + 'bloom'} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <path id={id + 'fire'} d="M96 74c5 13-15 18-15 34a19 19 0 0 0 38 0c0-8-3-14-7-19-1 6-3 8-6 10 2-12-2-19-10-25Z" />
      </defs>
      <circle cx="100" cy="100" r="97" fill={`url(#${id}face)`} stroke={`url(#${id}rim)`} />
      <circle cx="100" cy="100" r="92" stroke="#888" strokeOpacity=".14" />
      <circle cx="100" cy="100" r="63" stroke={`url(#${id}rim)`} strokeOpacity=".65" />
      {Array.from({ length: 81 }, (_, i) => (
        <path key={i} d={i % 5 ? 'M100 16v5' : 'M100 14v11'} transform={`rotate(${i * 3.6 - 144} 100 100)`}
          stroke={i <= intensity * 80 ? '#FF913D' : '#56565a'} strokeWidth={i % 5 ? 1 : 1.6}
          className="transition-colors duration-500 ease-out" />
      ))}
      <g transform="rotate(126 100 100)" stroke="#ff822f">
        <circle cx="100" cy="100" r="69" strokeWidth="5" pathLength="100" strokeDasharray="80 100"
          strokeDashoffset={80 * (1 - intensity)} opacity=".55" filter={`url(#${id}bloom)`}
          className="transition-[stroke-dashoffset] duration-500 ease-out" />
        <circle cx="100" cy="100" r="69" pathLength="100" strokeDasharray="80 100"
          strokeDashoffset={80 * (1 - intensity)} strokeLinecap="round" strokeWidth="1.6"
          className="transition-[stroke-dashoffset] duration-500 ease-out" />
      </g>
      <g style={{ transform: `scale(${0.78 + 0.35 * intensity})`, transformOrigin: '50% 58%' }}
        className="transition-transform duration-500 ease-out">
        <use href={`#${id}fire`} fill="#ff691e" filter={`url(#${id}bloom)`} opacity=".65" />
        <use href={`#${id}fire`} fill={`url(#${id}flame)`} />
        <path d="M100 119c-9 0-10-9-5-14 2-2 4-5 4-8 10 9 12 22 1 22Z" fill="#ffdc91" />
      </g>
    </svg>
  );
}

export function ThermalArcDemo({ className, defaultAutoPlay = true, showControls = true }: DemoProps) {
  const id = useId().replace(/:/g, '');
  const controller = useDemoController(defaultAutoPlay);
  const panel = useRef<SVGSVGElement>(null);
  const edge = useRef<SVGPathElement>(null);
  const peak = useRef<SVGGElement>(null);
  const notch = useRef<SVGGElement>(null);
  const size = useRef({ width: 0, height: 0 });
  const drag = useRef<number | null>(null);
  const target = useRef({ ...initial });
  const [motion] = useState(() => ({ mode: spring(2), heat: spring(0), vertical: spring(0) }));
  const last = useRef({ width: 0, height: 0, x: 0, y: 0, blend: 0 });
  const tourClock = useRef({ step: 0, time: 0 });
  const [selection, setSelection] = useState(initial);
  const { mode, heat, axis } = selection;
  const adjusting = axis === 'heat';

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => { size.current = entry.contentRect; });
    observer.observe(panel.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    drag.current = null;
    target.current = { ...initial };
    tourClock.current = { step: 0, time: 0 };
    setSelection(initial);
  }, [controller.resetVersion]);

  // Keep the continuous pointer position separate from the discrete cooking settings.
  function choose(axis: Axis, value: number) {
    const next = Math.round(value);
    const changed = axis !== target.current.axis || next !== Math.round(target.current[axis]);
    target.current.axis = axis;
    target.current[axis] = value;
    if (changed) setSelection(previous => ({ ...previous, axis, [axis]: next }));
    if (!controller.automatic.current) {
      const step = tour.findIndex(([key, n]) => axis === key && next === n);
      tourClock.current = { step, time: tour[step][2] };
    }
  }

  useDemoLoop(controller, (dt, auto) => {
    const clock = tourClock.current;
    if (auto) clock.time += dt;
    if (auto && clock.time >= tour[clock.step][2]) {
      clock.step = (clock.step + 1) % tour.length;
      clock.time = 0;
      const [axis, value] = tour[clock.step];
      choose(axis, value);
    }
    const { width, height } = size.current;
    if (!width || !height) return;
    const next = target.current;
    const x = motion.mode(next.mode, dt);
    const y = motion.heat(next.heat, dt);
    const blend = clamp(motion.vertical(next.axis === 'heat' ? 1 : 0, dt), 1);
    const prev = last.current;
    if (x === prev.x && y === prev.y && blend === prev.blend && width === prev.width && height === prev.height) return;
    last.current = { width, height, x, y, blend };
    const wave = edgePath(width, height, x, y, blend);
    edge.current?.setAttribute('d', wave.path);
    peak.current?.setAttribute('transform', `translate(${wave.x} ${wave.crest}) scale(${1 - blend})`);
    notch.current?.setAttribute('transform', `translate(${wave.dip} ${wave.y}) scale(${blend})`);
  });

  function handlers(axis: Axis) {
    function update(event: PointerEvent<HTMLDivElement>) {
      if (drag.current !== event.pointerId) return;
      const rect = panel.current!.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      choose(axis, axis === 'mode' ? pointerPosition(x, modes.length, modeX) : pointerPosition(y, effects.length, heatY));
    }
    return {
      onPointerDown(event: PointerEvent<HTMLDivElement>) {
        if (!event.isPrimary || event.button !== 0) return;
        drag.current = event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
        update(event);
      },
      onPointerMove: update,
      onLostPointerCapture(event: PointerEvent<HTMLDivElement>) {
        if (drag.current !== event.pointerId) return;
        drag.current = null;
        target.current[axis] = Math.round(target.current[axis]);
      },
    };
  }

  return (
    <DemoFrame controller={controller} label="灶台 · 与弧线交互" className={className} showControls={showControls}>
      <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 15% 12%,#222225,transparent 63%),linear-gradient(135deg,#101012,#0A0A0B 62%,#21160f)' }}>
        <svg ref={panel} className="pointer-events-none absolute inset-0 h-full w-full" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={id + 'line'} x1=".06" y1="1" x2=".96" y2="0">
              <stop stopColor="#a74c1e" stopOpacity=".4" />
              <stop offset=".18" stopColor="#ff7825" />
              <stop offset=".46" stopColor="#ffa452" />
              <stop offset=".8" stopColor="#ff7218" />
              <stop offset="1" stopColor="#ff7920" stopOpacity="0" />
            </linearGradient>
            <filter id={id + 'blur'} x="-15%" y="-15%" width="130%" height="130%">
              <feGaussianBlur stdDeviation="5" />
            </filter>
            <radialGradient id={id + 'aura'}>
              <stop stopColor="#fff7dd" />
              <stop offset=".11" stopColor="#ffa35e" stopOpacity=".85" />
              <stop offset=".45" stopColor="#ff6218" stopOpacity=".28" />
              <stop offset="1" stopColor="#ff5c0d" stopOpacity="0" />
            </radialGradient>
            <path ref={edge} id={id + 'edge'} />
          </defs>
          <use href={`#${id}edge`} transform="translate(5 6)" stroke="#050505" strokeWidth="11" />
          <use href={`#${id}edge`} transform="translate(3 4)" stroke="#967760" strokeOpacity=".25" />
          <g stroke={`url(#${id}line)`}>
            <use href={`#${id}edge`} strokeWidth="8" opacity=".82" filter={`url(#${id}blur)`} />
            <use href={`#${id}edge`} strokeWidth="2.7" />
          </g>
          <g ref={peak} transform="scale(0)"><circle r="34" fill={`url(#${id}aura)`} /><circle r="4" fill="#fff3db" /></g>
          <g ref={notch} transform="scale(0)"><circle r="34" fill={`url(#${id}aura)`} /><circle r="4" fill="#fff3db" /></g>
        </svg>
        <div className="pointer-events-none absolute inset-y-0 left-0 w-[min(84%,calc(100%-65px))] text-center">
          <Burner id={id} intensity={adjusting ? 0.2 + heat * 0.2 : [0.22, 0.85, 0.62, 0.98][mode]} />
          <div className="absolute top-[51%] flex h-[24%] w-full flex-col items-center justify-center gap-1.5 @max-[260px]:top-[46%] @max-[260px]:pl-1.5">
            <strong key={adjusting ? 'temperature' : mode}
              className="text-[clamp(20px,6.4cqw,30px)] font-medium tracking-wider transition duration-300 ease-out starting:translate-y-1 starting:opacity-0">
              {adjusting ? '加深焦化' : modes[mode][1]}
            </strong>
            <div key={axis} className={adjusting ? 'w-[min(94%,calc(45cqw+71px),280px)] rounded-xl border border-white/10 bg-white/[.045] px-1.5 py-2 transition duration-300 ease-out starting:translate-y-1 starting:opacity-0' : ''}>
              {adjusting && <div className="mb-1 text-[clamp(12px,3.6cqw,17px)] text-[#ffab66] tabular-nums">
                执行：205°C → {205 + heat * 5}°C (+{heat * 5}°C)
              </div>}
              <div key={adjusting ? effects[heat] : mode}
                className="text-[clamp(11px,3.2cqw,15px)] tracking-wide text-balance text-white/65 transition duration-300 ease-out starting:opacity-0">
                {adjusting ? effects[heat] : modes[mode][2]}
              </div>
            </div>
          </div>
        </div>
        <div {...handlers('heat')} role="group" aria-label="调节焦化程度"
          className="absolute top-0 right-0 h-[72%] w-[max(24%,85px)] cursor-ns-resize touch-pan-x">
          {effects.map((_, i) => (
            <button key={i} type="button" aria-pressed={heat === i}
              onClick={() => { controller.interact(); choose('heat', i); }}
              className={`absolute right-0 flex h-11 w-full -translate-y-1/2 cursor-ns-resize items-center justify-end text-[clamp(11px,3cqw,14px)] tabular-nums transition-colors duration-300 ease-out hover:text-white ${adjusting && i <= heat ? 'text-[#ffa45e]' : 'text-white/50'}`}
              style={{ top: `${heatY(i) / 0.72 * 100}%`, paddingRight: 'min(15.5cqw,73px)' }}>
              {i * 5}°C
              <span aria-hidden="true" className={`absolute right-[min(9cqw,42px)] h-px w-[min(3.5cqw,16px)] bg-current transition-opacity duration-300 ease-out ${adjusting && i === heat ? 'opacity-0' : 'opacity-60'}`} />
            </button>
          ))}
        </div>
        <div {...handlers('mode')} role="group" aria-label="选择烹饪模式"
          className="absolute inset-x-0 bottom-0 h-[28%] cursor-ew-resize touch-pan-y">
          {modes.map(([name], i) => (
            <button key={name} type="button" aria-pressed={mode === i}
              onClick={() => { controller.interact(); choose('mode', i); }}
              className={`absolute top-[35%] flex h-11 w-[18%] -translate-1/2 cursor-ew-resize items-center justify-center text-[clamp(12px,3.4cqw,16px)] hover:text-white ${mode === i ? 'text-white' : 'text-white/65'}`}
              style={{ left: `${modeX(i) * 100}%` }}>
              <span className={`w-[88%] max-w-24 rounded-full border py-1.5 transition duration-300 ease-out ${mode === i ? 'border-[#ffad71]/75 bg-[#ff7a2f]/30 shadow-[0_0_15px_#ff7a2f40]' : 'border-white/15 bg-white/5'}`}>{name}</span>
            </button>
          ))}
        </div>
      </div>
    </DemoFrame>
  );
}

export default ThermalArcDemo;
