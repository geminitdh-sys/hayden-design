'use client';

import { useEffect, useId, useRef } from 'react';

type DiagramProps = { visible: boolean };

// Advance only visible time. SVG geometry is updated without re-rendering the card.
function useDiagramTime(visible: boolean, paint: (seconds: number) => void) {
  const time = useRef(0);
  useEffect(() => {
    if (!visible) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame: number;
    let previous: number | undefined;
    function tick(now: number) {
      if (previous !== undefined) time.current += (now - previous) / 1000;
      previous = now;
      paint(time.current);
      frame = requestAnimationFrame(tick);
    }
    function start() {
      cancelAnimationFrame(frame);
      previous = undefined;
      if (reduced.matches) paint(5);
      else frame = requestAnimationFrame(tick);
    }
    start();
    reduced.addEventListener('change', start);
    return () => {
      reduced.removeEventListener('change', start);
      cancelAnimationFrame(frame);
    };
  }, [visible, paint]);
}

function smooth(t: number) {
  const n = Math.max(0, Math.min(1, t));
  return n * n * (3 - 2 * n);
}

export function FrostDiagram() {
  const id = useId();
  return (
    <div className="bts-ice-steps">
      {['待机', '唤醒', '归霜'].map((label, index) => (
        <div className="bts-ice-step" key={label} style={{ animationDelay: `${index * 2 - 6}s` }}>
          <svg aria-hidden="true" viewBox="0 0 72 72" fill="none">
            <defs>
              <linearGradient id={`${id}-glass-${index}`} x2=".65" y2="1">
                <stop stopColor="#daf0ff" stopOpacity=".46" />
                <stop offset=".54" stopColor="#6689aa" stopOpacity=".12" />
                <stop offset="1" stopColor="#91aecf" stopOpacity=".34" />
              </linearGradient>
              <radialGradient id={`${id}-mist-${index}`}>
                <stop stopColor="#b5d6f5" stopOpacity="0" />
                <stop offset=".6" stopColor="#accae5" stopOpacity=".35" />
                <stop offset="1" stopColor="#dce8f5" stopOpacity=".8" />
              </radialGradient>
            </defs>
            <rect x="6" y="6" width="60" height="60" rx="13" fill={`url(#${id}-glass-${index})`} stroke="#cee6ff" strokeOpacity=".72"/>
            <g className="bts-ice-lines" stroke="#e1f2ff" strokeWidth="2.2" strokeLinecap="round">
              <path d="M19 26h12m-12 10h34M19 45h23"/>
              <circle cx="49" cy="25" r="3" fill="#ceeaff" stroke="none"/>
            </g>
            <g className="bts-ice-mist">
              <rect x="7" y="7" width="58" height="58" rx="12" fill={`url(#${id}-mist-${index})`}/>
              <g transform="translate(36 36)" stroke="#eef7ff" strokeWidth="1.3" strokeLinecap="round">
                {Array.from({length: 6}, (_, i) => (
                  <path key={i} transform={`rotate(${60 * i})`} d="M0 0v-15m-4 3 4 4 4-4"/>
                ))}
              </g>
            </g>
            <path d="M12 20q0-8 8-8h10m13 48h9q8 0 8-8" stroke="#f3faff" strokeOpacity=".6" strokeLinecap="round"/>
          </svg>
          <span>{label}</span>
        </div>
      ))}
    </div>
  );
}

const streams = [-3, -2, -1, 0, 1, 2, 3];

export function AirDiagram({ visible }: DiagramProps) {
  const lines = useRef<SVGGElement>(null);
  const figure = useRef<HTMLDivElement>(null);
  useDiagramTime(visible, time => {
    if (!lines.current || !figure.current) return;
    const t = time % 6;
    // A 0.9 s transition centered at each three-second boundary.
    const pull = smooth((1.95 - Math.abs(t - 4.5)) / .9) + 1 - smooth((t + .45) / .9);
    const mode = pull >= .5 ? 'exhaust' : 'aroma';
    if (figure.current.dataset.mode !== mode) figure.current.dataset.mode = mode;
    // Integrating the two speeds keeps the dashes continuous through mode changes.
    const distance = Math.floor(time / 6) * 342 + 24 * t + 66 * Math.max(0, t - 3);
    streams.forEach((n, i) => {
      const line = lines.current!.children[i];
      const bottom = 120 + n * (6 + 18 * pull);
      const top = 120 + n * (31 - 28 * pull);
      const wave = Math.sin(time * 1.8 + n * .65) * 9;
      const y = 18 + Math.abs(n) ** 2 * (1 - pull) * 2.9;
      line.setAttribute('d', `M${bottom} 83 C${bottom + wave} 53 ${top - wave} 61 ${top} ${y}`);
      line.setAttribute('stroke-dashoffset', String(-distance + i * 3));
    });
  });

  return (
    <div ref={figure} className="bts-air" data-mode="aroma">
      <svg aria-hidden="true" viewBox="0 0 240 92" fill="none" stroke="currentColor" strokeLinecap="round">
        <g ref={lines} strokeDasharray="5 6" strokeWidth="1.65">
          {streams.map(n => <path key={n} opacity={1 - Math.abs(n) * .13} />)}
        </g>
        <ellipse cx="120" cy="12" rx="42" ry="5" strokeWidth="4" opacity=".42" style={{ filter: 'blur(4px)' }} />
        <ellipse cx="120" cy="12" rx="42" ry="5" strokeWidth="1.5" />
        <path d="M92 86h56" strokeWidth="1.2" opacity=".38"/>
      </svg>
      <div className="bts-caption">
        <span>留香 · 降低风量</span>
        <span>强排 · 加强吸力</span>
      </div>
    </div>
  );
}

const rail = 'M20 75H182A18 18 0 0 0 200 57V9';
const modes = [49, 105, 161];
const ticks = [55, 44, 33, 22, 11];

export function HeatDiagram({ visible }: DiagramProps) {
  const figure = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const dot = useRef<SVGGElement>(null);
  const markers = useRef<SVGGElement>(null);
  const length = useRef(0);
  useDiagramTime(visible, time => {
    if (!path.current || !dot.current || !markers.current || !figure.current) return;
    const t = time % 6;
    length.current ||= path.current.getTotalLength();
    const distance = 162 * smooth(t / 2.8) + (length.current - 162) * smooth((t - 2.8) / 2.4);
    const point = path.current.getPointAtLength(distance);
    const mode = t < 2.8 ? 'horizontal' : 'vertical';
    if (figure.current.dataset.mode !== mode) figure.current.dataset.mode = mode;
    path.current.style.strokeDashoffset = String(1 - distance / length.current);
    dot.current.setAttribute('transform', `translate(${point.x}, ${point.y})`);
    markers.current.parentElement!.style.opacity = String(smooth(t / .3) * (1 - smooth((t - 5.6) / .4)));
    const nodes = markers.current.children;
    for (let i = 0; i < nodes.length; i++) {
      const on = i < modes.length ? point.x >= modes[i] : point.y <= ticks[i - modes.length];
      nodes[i].classList.toggle('bts-lit', on);
    }
  });

  return (
    <div ref={figure} className="bts-heat" data-mode="horizontal">
      <svg aria-hidden="true" viewBox="0 0 240 92" fill="none" stroke="currentColor" strokeLinecap="round">
        <path d={rail} strokeWidth="1.6" opacity=".45"/>
        {modes.map(x => <circle key={x} cx={x} cy="75" r="4" fill="#201813" />)}
        {ticks.map(y => <path key={y} d={`M182 ${y}h12`} opacity=".4" />)}
        <g>
          <path ref={path} d={rail} pathLength="1" strokeDasharray="1" strokeDashoffset="1" strokeWidth="2.5" style={{ filter: 'drop-shadow(0 0 4px #ff7a2f)' }}/>
          <g ref={markers} className="bts-markers" strokeWidth="2" fill="currentColor">
            {modes.map(x => <circle key={x} cx={x} cy="75" r="4"/>)}
            {ticks.map(y => <path key={y} d={`M182 ${y}h12`}/>)}
          </g>
          <g ref={dot} transform="translate(20 75)" stroke="none">
            <circle r="10" fill="#ff7929" style={{ filter: 'blur(5px)' }}/>
            <circle r="4" fill="#fff2d7"/>
          </g>
        </g>
      </svg>
      <div className="bts-caption">
        <span>横向 · 选模式</span>
        <span>纵向 · 调程度</span>
      </div>
    </div>
  );
}
