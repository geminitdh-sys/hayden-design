import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { Activity, Crosshair, Eye, Layers3, Pause, Play, ScanLine } from "lucide-react";
import { useReducedMotion } from "motion/react";
import "./conning-research-console.css";

type Layout = "baseline" | "optimized";
type PanelId = "heading" | "speed" | "wind" | "depth" | "rudder" | "engine";
type Panel = { id: PanelId; x: number; y: number; w: number; h: number };

const labels: Record<PanelId, [string, string]> = {
  heading: ["航向", "Heading"], speed: ["对地航速", "Speed over ground"],
  wind: ["相对风向", "Relative wind"], depth: ["水深", "Water depth"],
  rudder: ["舵角", "Rudder angle"], engine: ["推进系统", "Propulsion"],
};

function getPanels(layout: Layout, compact: boolean): Panel[] {
  if (compact) return [
    { id: "heading", x: 3, y: layout === "optimized" ? 3 : 27, w: 94, h: 40 },
    { id: "speed", x: 3, y: layout === "optimized" ? 47 : 3, w: 45, h: 20 },
    { id: "depth", x: 52, y: layout === "optimized" ? 47 : 3, w: 45, h: 20 },
    { id: "engine", x: 3, y: 71, w: 94, h: 26 },
  ];
  const optimized = layout === "optimized";
  return [
    { id: "heading", x: optimized ? 2 : 29.5, y: 4, w: 41, h: 59 },
    { id: "speed", x: optimized ? 45 : 2, y: 4, w: 25, h: 28 },
    { id: "wind", x: 72, y: 4, w: 26, h: 28 },
    { id: "depth", x: optimized ? 45 : 72, y: 35, w: optimized ? 25 : 26, h: 28 },
    { id: "rudder", x: optimized ? 72 : 2, y: 35, w: optimized ? 26 : 25, h: 28 },
    { id: "engine", x: 2, y: 67, w: 96, h: 29 },
  ];
}

function Compass() {
  return <svg className="conning-compass" viewBox="0 0 300 250" aria-hidden="true">
    <circle cx="150" cy="122" r="100" className="compass-orbit" />
    <circle cx="150" cy="122" r="82" className="compass-inner" />
    <g className="compass-rose">
      {Array.from({ length: 60 }, (_, i) => <line key={i} x1="150" y1="25" x2="150" y2={i % 5 === 0 ? 36 : 30} transform={`rotate(${i * 6} 150 122)`} className={i % 5 === 0 ? "compass-major" : "compass-minor"} />)}
      <text x="150" y="58" textAnchor="middle">N</text><text x="219" y="127" textAnchor="middle">E</text>
      <text x="150" y="197" textAnchor="middle">S</text><text x="81" y="127" textAnchor="middle">W</text>
    </g>
    <path d="M150 12 L144 23 L156 23 Z" className="compass-marker" />
    <path d="M150 76 L161 105 L150 99 L139 105 Z" className="compass-ship" />
    <text className="compass-value" x="150" y="141" textAnchor="middle">086<tspan className="compass-degree">°</tspan></text>
    <text className="compass-caption" x="150" y="163" textAnchor="middle">TRUE HEADING</text>
    <path d="M64 223 H125 M175 223 H236" className="compass-crosshair" />
    <text className="compass-caption" x="150" y="227" textAnchor="middle">HDG</text>
  </svg>;
}

function Instrument({ id, en }: { id: PanelId; en: boolean }) {
  if (id === "heading") return <Compass />;
  if (id === "engine") return <div className="conning-engines">
    {["PORT", "STBD"].map((side, index) => <div className="conning-engine" key={side}>
      <div><span>{side}</span><strong>{index ? "742" : "740"}<small>rpm</small></strong></div>
      <div className="conning-engine-bars">{Array.from({ length: 24 }, (_, i) => <i key={i} className={i < 19 ? "is-lit" : ""} style={{ "--bar-delay": `${i * -0.13}s` } as CSSProperties} />)}</div>
      <span className="conning-engine-note">{en ? "SYNCHRONIZED" : "双机协同"}<b>72%</b></span>
    </div>)}
  </div>;
  if (id === "rudder") return <div className="conning-rudder">
    <strong>02.4<small>°</small></strong>
    <div className="conning-rudder-scale"><span /><i /></div>
    <div className="conning-scale-labels"><span>PORT</span><span>STBD</span></div>
  </div>;
  return <>
    <div className="conning-reading"><strong>{id === "speed" ? "12.4" : id === "depth" ? "28.6" : "045"}</strong><span>{id === "speed" ? "kn" : id === "depth" ? "m" : "°"}</span></div>
    {id === "wind" ? <div className="conning-wind"><span>↗</span><b>6.8 <small>m/s</small></b><i>NE</i></div> :
      <svg className="conning-sparkline" viewBox="0 0 200 30" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 26 H200 M0 13 H200" className="sparkline-grid" />
        <path d={id === "speed" ? "M0 23 L12 24 L24 18 L36 20 L48 15 L60 17 L72 10 L84 13 L96 8 L108 11 L120 7 L132 10 L144 5 L156 9 L168 5 L180 7 L200 4" : "M0 8 L15 10 L30 7 L45 13 L60 10 L75 14 L90 11 L105 16 L120 13 L135 19 L150 15 L165 19 L180 17 L200 22"} className="sparkline-data" />
      </svg>}
  </>;
}

export default function ConningResearchConsole({ en }: { en: boolean }) {
  const reduced = useReducedMotion();
  const host = useRef<HTMLDivElement>(null);
  const gaze = useRef<SVGGElement>(null);
  const elapsed = useRef(0);
  const gradientId = useId().replace(/:/g, "");
  const [layout, setLayout] = useState<Layout>("optimized");
  const [layer, setLayer] = useState<"scanpath" | "heatmap">("scanpath");
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [foreground, setForeground] = useState(true);
  const [compact, setCompact] = useState(false);
  const [active, setActive] = useState(0);
  const running = visible && foreground && !paused && !reduced;

  useEffect(() => {
    const query = window.matchMedia("(max-width: 640px)");
    const resize = () => setCompact(query.matches);
    const visibility = () => setForeground(!document.hidden);
    resize(); visibility();
    query.addEventListener("change", resize);
    document.addEventListener("visibilitychange", visibility);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.05 });
    if (host.current) observer.observe(host.current);
    return () => { observer.disconnect(); query.removeEventListener("change", resize); document.removeEventListener("visibilitychange", visibility); };
  }, []);

  const panels = useMemo(() => getPanels(layout, compact), [layout, compact]);
  const viewport = compact ? { w: 560, h: 650 } : { w: 900, h: 540 };
  const points = useMemo(() => {
    const sequence: PanelId[] = layout === "optimized"
      ? (compact ? ["heading", "speed", "depth", "heading", "engine"] : ["heading", "speed", "depth", "heading", "engine", "rudder"])
      : (compact ? ["depth", "engine", "speed", "heading", "depth"] : ["wind", "speed", "engine", "depth", "heading", "rudder"]);
    return sequence.map((id, i) => {
      const panel = panels.find(p => p.id === id)!;
      return { id, x: (panel.x + panel.w * (id === "engine" ? 0.3 : 0.5) + (i === 3 ? 2 : 0)) / 100 * viewport.w, y: (panel.y + panel.h * 0.52) / 100 * viewport.h };
    });
  }, [panels, layout, compact, viewport.w, viewport.h]);

  useEffect(() => { elapsed.current = 0; setActive(0); }, [points]);

  useEffect(() => {
    let raf = 0;
    let last = 0;
    let previous = -1;
    const draw = (time: number) => {
      if (last && running) elapsed.current += Math.min(time - last, 60);
      last = time;
      const position = elapsed.current / 1600;
      const index = Math.floor(position) % points.length;
      const current = points[index];
      const next = points[(index + 1) % points.length];
      const travel = Math.max(0, ((position % 1) - 0.68) / 0.32);
      const blend = travel * travel * (3 - 2 * travel);
      gaze.current?.setAttribute("transform", `translate(${current.x + (next.x - current.x) * blend} ${current.y + (next.y - current.y) * blend})`);
      if (previous !== index) { previous = index; setActive(index); }
      if (running) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [points, running]);

  const current = points[active % points.length];
  const optimized = layout === "optimized";

  return <div ref={host} className="conning-console" data-running={running} data-layout={layout} data-layer={layer} role="region" aria-label={en ? "Interactive eye-tracking HMI demonstration" : "眼动研究 HMI 交互演示"}>
    <div className="conning-topbar">
      <div className="conning-brand"><Crosshair size={18} /><span>ATTENTION LAB<span className="conning-brand-divider">/</span><b>MARITIME HMI</b></span></div>
      <span className="conning-session"><i />{en ? "RESEARCH DEMO" : "研究过程演示"}</span>
    </div>

    <div className="conning-intro">
      <div><span className="conning-eyebrow">DESIGNED AROUND ATTENTION</span><h4>{en ? <>Follow the gaze.<br /><em>Refine the interface.</em></> : <>让视线，<em>定义界面。</em></>}</h4><p>{en ? "From visual attention to a clearer navigation experience." : "从注视行为出发，重新组织航行信息。"}</p></div>
      <div className="conning-layout-switch" role="group" aria-label={en ? "Interface layout" : "界面布局"}>
        <button type="button" aria-pressed={!optimized} onClick={() => setLayout("baseline")}><Layers3 size={14} />{en ? "Original" : "原始布局"}</button>
        <button type="button" aria-pressed={optimized} onClick={() => setLayout("optimized")}><ScanLine size={14} />{en ? "Optimized" : "优化布局"}</button>
      </div>
    </div>

    <div className="conning-workspace">
      <div className="conning-display">
        <div className="conning-display-bar"><span><i />CONNING / {optimized ? "FOCUS" : "REFERENCE"}</span><span>{en ? "COASTAL NAVIGATION" : "近岸航行场景"}</span></div>
        <div className="conning-board" style={{ aspectRatio: `${viewport.w} / ${viewport.h}` }}>
          {panels.map(panel => <div key={panel.id} className={`conning-panel conning-panel-${panel.id}`} data-active={current.id === panel.id} style={{ left: `${panel.x}%`, top: `${panel.y}%`, width: `${panel.w}%`, height: `${panel.h}%` }}>
            <div className="conning-panel-label"><span>{compact && en && panel.id === "speed" ? "Speed" : labels[panel.id][en ? 1 : 0]}</span><i>{panel.id === "heading" ? "HDG" : panel.id === "speed" ? "SOG" : panel.id === "depth" ? "DPT" : panel.id === "wind" ? "WND" : panel.id === "rudder" ? "RUD" : "ENG"}</i></div>
            <Instrument id={panel.id} en={en} />
            <span className="conning-panel-corner" />
          </div>)}
          <div className="conning-scan-sweep" aria-hidden="true" />
          <svg className="conning-gaze-overlay" viewBox={`0 0 ${viewport.w} ${viewport.h}`} preserveAspectRatio="none" aria-hidden="true">
            <defs><radialGradient id={gradientId}><stop offset="0" stopColor="#ffbd78" stopOpacity=".7" /><stop offset=".3" stopColor="#e7c86b" stopOpacity=".4" /><stop offset=".65" stopColor="#7de9c6" stopOpacity=".2" /><stop offset="1" stopColor="#7de9c6" stopOpacity="0" /></radialGradient></defs>
            <g className="conning-heat-layer">{points.map((point, i) => <circle key={i} cx={point.x} cy={point.y} r={point.id === "heading" ? 115 : 75} fill={`url(#${gradientId})`} style={{ animationDelay: `${i * -0.6}s` }} />)}</g>
            <g className="conning-path-layer">
              <polyline className="conning-gaze-line" points={[...points, points[0]].map(point => `${point.x},${point.y}`).join(" ")} />
              {points.map((point, i) => <g key={i} transform={`translate(${point.x} ${point.y})`} className="conning-fixation" data-active={active === i}><circle r={i === 0 ? 19 : 13} /><circle r="3" /><text x="17" y="-17">{String(i + 1).padStart(2, "0")}</text></g>)}
            </g>
            <g ref={gaze} className="conning-gaze-cursor"><circle className="conning-gaze-halo" r="25" /><circle r="9" /><path d="M-35 0 H-19 M19 0 H35 M0 -35 V-19 M0 19 V35" /><circle className="conning-gaze-core" r="3" /></g>
          </svg>
        </div>
        <div className="conning-display-footer"><span><i className="conning-legend-aoi" />{en ? "Area of interest" : "兴趣区 AOI"}</span><span><i className="conning-legend-gaze" />{layer === "scanpath" ? (en ? "Gaze sequence" : "注视序列") : (en ? "Attention density" : "注意力分布")}</span><b>HMI / 01</b></div>
      </div>

      <aside className="conning-analysis" aria-label={en ? "Attention analysis" : "注意力分析"}>
        <div className="conning-analysis-title"><Eye size={17} /><span>{en ? "Attention analysis" : "视觉注意力分析"}</span><Activity size={16} /></div>
        <div className="conning-layer-switch" role="group" aria-label={en ? "Visualization layer" : "可视化图层"}>
          <button type="button" aria-pressed={layer === "scanpath"} onClick={() => setLayer("scanpath")}>{en ? "Scanpath" : "注视轨迹"}</button>
          <button type="button" aria-pressed={layer === "heatmap"} onClick={() => setLayer("heatmap")}>{en ? "Heatmap" : "注意力热图"}</button>
        </div>
        <div className="conning-focus-readout"><span>FIXATION / AOI</span><strong>{labels[current.id][en ? 1 : 0]}</strong><div className="conning-signal">{Array.from({ length: 28 }, (_, i) => <i key={i} style={{ height: `${15 + ((i * 17 + 11) % 37)}px`, animationDelay: `${i * -0.12}s` }} />)}</div><span className="conning-readout-caption">{en ? "SIMULATED ATTENTION SIGNAL" : "模拟注视信号"}</span></div>
        <div className="conning-insight" aria-live="polite"><span>{optimized ? "TASK-ORIENTED" : "DISTRIBUTED"}</span><h5>{optimized ? (en ? "Bring priorities into focus." : "让关键信息，进入视线。") : (en ? "A scattered search path." : "看见视线中的搜索成本。")}</h5><p>{optimized ? (en ? "Group heading and speed. Build a visual hierarchy around the navigation task." : "聚合航向与航速，以任务优先级建立信息层级，形成更连贯的视觉路径。") : (en ? "Separated navigation information leads the illustrative gaze path across distant regions." : "关键航行信息分布在不同区域，注视路径在多个兴趣区之间往返。")}</p></div>
        <div className="conning-measures"><span>{en ? "EVALUATION FRAMEWORK" : "眼动评估框架"}</span><div><abbr title={en ? "Time to first fixation" : "首次注视时间"}>TTFF</abbr><abbr title={en ? "Relative fixation time" : "相对注视时间"}>RFT</abbr><abbr title={en ? "AOI fixation count" : "兴趣区注视点数"}>AFC</abbr></div></div>
      </aside>
    </div>

    <div className="conning-bottom-bar"><div className="conning-process"><span><b>01</b>{en ? "Observe" : "捕捉视线"}</span><i /><span><b>02</b>{en ? "Analyze" : "分析注意"}</span><i /><span className={optimized ? "is-current" : ""}><b>03</b>{en ? "Refine" : "优化界面"}</span></div><button className="conning-pause" type="button" disabled={!!reduced} aria-pressed={paused || !!reduced} onClick={() => setPaused(value => !value)}>{paused || reduced ? <Play size={14} /> : <Pause size={14} />}{reduced ? (en ? "Reduced motion" : "已减少动态效果") : paused ? (en ? "Resume" : "继续演示") : (en ? "Pause" : "暂停演示")}</button></div>
    <p className="conning-disclaimer">{en ? "Interactive research illustration · Gaze paths and instrument values are simulated, not experimental results." : "交互研究示意 · 注视轨迹与仪表数值均为模拟，不代表实际实验结果。"}</p>
  </div>;
}
