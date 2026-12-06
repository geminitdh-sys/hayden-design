import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Pause, Play } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { aoiRegions, appendVisit, dwellShares, scanNodes, type ExperimentKind, type Point } from "../lib/attentionExperimentModel";

type InputSource = "pointer" | "keyboard" | "touch";
type ExperimentApi = {
  pointer: (event: PointerEvent<HTMLDivElement>) => void;
  leave: () => void;
  select: (index: number, source: InputSource) => void;
  focus: () => void;
  blur: () => void;
  move: (x: number, y: number) => void;
  pause: (value: boolean) => void;
};

const idleApi: ExperimentApi = {
  pointer: () => {}, leave: () => {}, select: () => {}, focus: () => {},
  blur: () => {}, move: () => {}, pause: () => {},
};
const accent = "#d2e8a3";
const muted = "#8e969c";
const line = "rgba(255,255,255,.08)";

export default function AttentionExperiment({ kind, en }: { kind: ExperimentKind; en: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const readout = useRef<HTMLOutputElement>(null);
  const sequence = useRef<HTMLSpanElement>(null);
  const modeLabel = useRef<HTMLSpanElement>(null);
  const api = useRef<ExperimentApi>(idleApi);
  const pausedRef = useRef(false);
  const pointerType = useRef("mouse");
  const [paused, setPaused] = useState(false);
  const reduced = !!useReducedMotion();
  const label = kind === "fixation" ? (en ? "Fixation experiment" : "注视实验")
    : kind === "scanpath" ? (en ? "Scanpath experiment" : "扫视路径实验")
      : (en ? "Areas of interest experiment" : "兴趣区实验");

  useEffect(() => {
    const element = host.current;
    const surface = stage.current;
    const bitmap = canvas.current;
    const context = bitmap?.getContext("2d");
    if (!element || !surface || !bitmap || !context) return;
    let width = 320;
    let height = 240;
    let frame = 0;
    let lastFrame = 0;
    let lastReadout = -Infinity;
    let visible = false;
    let foreground = !document.hidden;
    let stopped = pausedRef.current;
    let disposed = false;
    let hovering = false;
    let keyboard = false;
    let touchTime = 0;
    let elapsed = 0;
    let dwell = 0;
    let autoStep = -1;
    let selected = -1;
    let visits: number[] = [];
    let jumps = 0;
    let durations = [0, 0, 0];
    let target: Point = { x: 0.5, y: 0.5 };
    let position = { ...target };
    let fixationAnchor = { ...target };
    let wasManual = false;
    const targetButtons = [...surface.querySelectorAll<HTMLButtonElement>("[data-target]")];
    const running = () => visible && foreground && !stopped && !reduced;
    const manual = () => hovering || keyboard || touchTime > 0;
    const setText = (node: HTMLElement | null, value: string) => {
      if (node && node.textContent !== value) node.textContent = value;
    };

    const resetSession = () => {
      dwell = 0; elapsed = 0; autoStep = -1; selected = -1;
      visits = []; jumps = 0; durations = [0, 0, 0]; lastReadout = -Infinity;
    };
    const select = (index: number) => {
      if (kind === "scanpath") {
        const next = appendVisit(visits, index);
        if (next !== visits) {
          if (visits.length) jumps += 1;
          visits = next;
        }
      }
      selected = index;
    };
    const beginManual = () => {
      if (!wasManual) { resetSession(); wasManual = true; }
    };
    const requestPaint = () => {
      if (!frame && visible && foreground && !disposed) frame = requestAnimationFrame(paint);
    };
    const point = (p: Point) => ({ x: p.x * width, y: p.y * height });
    const ring = (x: number, y: number, radius: number, opacity = 1) => {
      context.globalAlpha = opacity;
      context.beginPath(); context.arc(x, y, radius, 0, Math.PI * 2); context.stroke();
      context.globalAlpha = 1;
    };
    const glow = (x: number, y: number, radius: number, strength: number) => {
      const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, `rgba(198,240,117,${strength})`);
      gradient.addColorStop(0.4, `rgba(210,232,163,${strength * 0.3})`);
      gradient.addColorStop(1, "rgba(210,232,163,0)");
      context.fillStyle = gradient; context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    };
    const drawGrid = () => {
      context.clearRect(0, 0, width, height);
      context.lineWidth = 1; context.strokeStyle = "rgba(255,255,255,.035)";
      context.beginPath();
      for (let x = 16; x < width; x += 24) { context.moveTo(x, 0); context.lineTo(x, height); }
      for (let y = 16; y < height; y += 24) { context.moveTo(0, y); context.lineTo(width, y); }
      context.stroke();
      context.font = "9px ui-monospace, Consolas, monospace";
      context.fillStyle = "#525b62"; context.textAlign = "left";
      context.fillText(en ? "POINTER / SIMULATION" : "指针 / 模拟实验", 14, 21);
      context.strokeStyle = "#525b62";
      for (const x of [10, width - 10]) for (const y of [10, height - 10]) {
        context.beginPath(); context.moveTo(x - 3, y); context.lineTo(x + 3, y);
        context.moveTo(x, y - 3); context.lineTo(x, y + 3); context.stroke();
      }
    };
    const drawFixation = () => {
      const p = point(position);
      const radius = 13 + Math.min(22, dwell / 220);
      glow(p.x, p.y, 65 + radius, 0.08 + Math.sin(elapsed * 1.9) * 0.025);
      context.lineWidth = 1; context.strokeStyle = accent;
      ring(p.x, p.y, radius, 0.85);
      ring(p.x, p.y, radius + 13, 0.4);
      ring(p.x, p.y, radius + 27 + Math.sin(elapsed * 1.9) * 3, 0.15);
      context.fillStyle = accent; context.beginPath(); context.arc(p.x, p.y, 2.5, 0, Math.PI * 2); context.fill();
      context.strokeStyle = "rgba(210,232,163,.15)";
      context.beginPath(); context.moveTo(p.x - 60, p.y); context.lineTo(p.x + 60, p.y);
      context.moveTo(p.x, p.y - 60); context.lineTo(p.x, p.y + 60); context.stroke();
    };
    const drawScanpath = () => {
      context.lineWidth = 1; context.strokeStyle = "rgba(210,232,163,.62)";
      for (let i = 1; i < visits.length; i += 1) {
        const a = point(scanNodes[visits[i - 1]]);
        const b = point(scanNodes[visits[i]]);
        context.setLineDash([4, 5]); context.lineDashOffset = -elapsed * 7;
        context.beginPath(); context.moveTo(a.x, a.y); context.lineTo(b.x, b.y); context.stroke();
        context.setLineDash([]);
        const angle = Math.atan2(b.y - a.y, b.x - a.x);
        const x = a.x + (b.x - a.x) * 0.64;
        const y = a.y + (b.y - a.y) * 0.64;
        context.beginPath();
        context.moveTo(x - Math.cos(angle - 0.5) * 6, y - Math.sin(angle - 0.5) * 6);
        context.lineTo(x, y);
        context.lineTo(x - Math.cos(angle + 0.5) * 6, y - Math.sin(angle + 0.5) * 6);
        context.stroke();
      }
      scanNodes.forEach((node, index) => {
        const p = point(node);
        const active = index === selected;
        const order = visits.lastIndexOf(index);
        if (active) glow(p.x, p.y, 38, 0.15);
        context.strokeStyle = active ? accent : line;
        ring(p.x, p.y, active ? 14 + Math.sin(elapsed * 2) * 2 : 12);
        context.fillStyle = order >= 0 ? accent : muted;
        context.beginPath(); context.arc(p.x, p.y, active ? 4 : 3, 0, Math.PI * 2); context.fill();
        context.textAlign = "center"; context.font = "10px ui-monospace, Consolas, monospace";
        context.fillStyle = active ? accent : muted;
        context.fillText(String(index + 1).padStart(2, "0"), p.x, p.y + 30);
        if (order >= 0) {
          context.font = "8px ui-monospace, Consolas, monospace"; context.fillStyle = "#525b62";
          context.fillText(`#${order + 1}`, p.x, p.y - 21);
        }
      });
      context.textAlign = "left";
    };
    const drawAoi = () => {
      const shares = dwellShares(durations);
      aoiRegions.forEach((region, index) => {
        const x = region.x * width, y = region.y * height;
        const w = region.width * width, h = region.height * height;
        const active = index === selected;
        context.fillStyle = "#111417"; context.fillRect(x, y, w, h);
        if (active) {
          context.save(); context.beginPath(); context.rect(x, y, w, h); context.clip();
          glow(x + w / 2, y + h / 2, Math.max(w, h) * 0.8, 0.09 + Math.sin(elapsed * 1.8) * 0.025);
          context.restore();
        }
        context.strokeStyle = active ? accent : "rgba(255,255,255,.16)";
        context.lineWidth = 1; context.strokeRect(x, y, w, h);
        context.font = "9px ui-monospace, Consolas, monospace";
        context.fillStyle = active ? accent : muted;
        context.fillText(`AOI_0${index + 1}`, x + 9, y + 16);
        context.fillStyle = active ? accent : "#525b62";
        context.fillText(`${shares[index]}%`, x + 9, y + h - 11);
        context.strokeStyle = line;
        for (let i = 0; i < (index === 0 ? 4 : 1); i += 1) {
          context.beginPath(); context.moveTo(x + 9, y + 33 + i * 17);
          context.lineTo(x + w * (i % 2 ? 0.65 : 0.83), y + 33 + i * 17); context.stroke();
        }
      });
    };
    const updateReadout = () => {
      const currentMode = manual() ? "manual" : reduced ? "static" : "auto";
      element.dataset.mode = currentMode;
      element.dataset.running = String(running());
      setText(modeLabel.current, stopped ? (en ? "PAUSED" : "已暂停") : currentMode === "manual"
        ? (en ? "POINTER INPUT" : "手动探索") : currentMode === "static" ? (en ? "REDUCED MOTION" : "减少动态") : (en ? "AUTO SIMULATION" : "自动模拟"));
      setText(readout.current, kind === "fixation" ? `${Math.floor(dwell / 10) * 10} ms`
        : kind === "scanpath" ? String(jumps).padStart(2, "0")
          : selected < 0 ? "AOI_— · 0%" : `AOI_0${selected + 1} · ${dwellShares(durations)[selected]}%`);
      setText(sequence.current, kind === "scanpath" ? visits.map(index => String(index + 1).padStart(2, "0")).join(" → ") || "—"
        : kind === "aoi" ? dwellShares(durations).map((share, index) => `0${index + 1}: ${share}%`).join(" / ")
          : `X ${String(Math.round(position.x * 100)).padStart(3, "0")} · Y ${String(Math.round(position.y * 100)).padStart(3, "0")}`);
      targetButtons.forEach((button, index) => {
        const active = String(selected === index);
        if (button.getAttribute("aria-pressed") !== active) button.setAttribute("aria-pressed", active);
      });
    };
    function paint(now: number) {
      frame = 0;
      if (disposed || !visible || !foreground) return;
      if (running() && lastFrame && now - lastFrame < 1000 / 30) {
        if (running()) frame = requestAnimationFrame(paint);
        return;
      }
      const dt = running() && lastFrame ? Math.min((now - lastFrame) / 1000, 0.066) : 0;
      lastFrame = running() ? now : 0;
      elapsed += dt;
      touchTime = Math.max(0, touchTime - dt);
      const isManual = manual();
      if (!isManual && wasManual) { resetSession(); wasManual = false; }
      if (!isManual && !reduced) {
        const step = Math.floor(elapsed / (kind === "scanpath" ? 1.55 : 2.8));
        if (step !== autoStep) {
          autoStep = step;
          if (kind === "fixation") {
            target = scanNodes[[1, 3, 2, 0, 4][step % 5]];
            fixationAnchor = target; dwell = 0;
          } else select(kind === "scanpath" ? [0, 2, 1, 3, 4, 2][step % 6] : [0, 1, 0, 2, 1][step % 5]);
        }
      }
      const smooth = reduced || stopped ? 1 : 1 - Math.exp(-dt * 9);
      position = { x: position.x + (target.x - position.x) * smooth, y: position.y + (target.y - position.y) * smooth };
      if (kind === "fixation") dwell += dt * 1000;
      if (kind === "aoi" && selected >= 0) durations[selected] += dt * 1000;
      drawGrid();
      if (kind === "fixation") drawFixation();
      else if (kind === "scanpath") drawScanpath();
      else drawAoi();
      if (!running() || now - lastReadout >= 100) { updateReadout(); lastReadout = now; }
      if (running()) frame = requestAnimationFrame(paint);
    }
    const updateActivity = () => {
      foreground = !document.hidden;
      cancelAnimationFrame(frame); frame = 0; lastFrame = 0;
      element.dataset.running = String(running());
      if (visible && foreground) requestPaint();
    };
    const resize = () => {
      const bounds = surface.getBoundingClientRect();
      width = Math.max(1, bounds.width); height = Math.max(1, bounds.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      bitmap.width = Math.round(width * dpr); bitmap.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      requestPaint();
    };
    const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; updateActivity(); }, { threshold: 0.03 });
    const resizeObserver = new ResizeObserver(resize);
    intersection.observe(surface); resizeObserver.observe(surface);
    document.addEventListener("visibilitychange", updateActivity);
    resize();
    api.current = {
      pointer: event => {
        if (event.pointerType !== "mouse") return;
        beginManual(); hovering = true; keyboard = false;
        const bounds = surface.getBoundingClientRect();
        const next = { x: Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)), y: Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height)) };
        if (Math.hypot((next.x - fixationAnchor.x) * width, (next.y - fixationAnchor.y) * height) > 14) { dwell = 0; fixationAnchor = next; }
        target = next;
        if (kind === "scanpath") {
          const nearest = scanNodes.findIndex(node => Math.hypot((next.x - node.x) * width, (next.y - node.y) * height) <= 22);
          if (nearest >= 0) select(nearest);
        }
        if (kind === "aoi") selected = aoiRegions.findIndex(r => next.x >= r.x && next.x <= r.x + r.width && next.y >= r.y && next.y <= r.y + r.height);
        requestPaint();
      },
      leave: () => { hovering = false; requestPaint(); },
      select: (index, source) => {
        beginManual();
        if (source === "keyboard") keyboard = true;
        else if (source === "touch") { keyboard = false; hovering = false; touchTime = 2.5; }
        else { keyboard = false; hovering = true; }
        select(index); requestPaint();
      },
      focus: () => { beginManual(); keyboard = true; requestPaint(); },
      blur: () => { keyboard = false; requestPaint(); },
      move: (x, y) => {
        beginManual(); keyboard = true;
        target = { x: Math.max(0.1, Math.min(0.9, target.x + x)), y: Math.max(0.18, Math.min(0.85, target.y + y)) };
        fixationAnchor = target; dwell = 0; requestPaint();
      },
      pause: value => { stopped = value; updateActivity(); },
    };
    return () => {
      disposed = true; cancelAnimationFrame(frame); intersection.disconnect(); resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", updateActivity); api.current = idleApi;
    };
  }, [kind, en, reduced]);

  const metric = kind === "fixation" ? (en ? "FIXATION" : "注视停留") : kind === "scanpath" ? (en ? "SACCADES" : "扫视跳转") : (en ? "DWELL SHARE" : "模拟停留占比");
  const selectTarget = (index: number, source: InputSource) => api.current.select(index, source);
  return (
    <div ref={host} className="attention-experiment" data-kind={kind} data-mode={reduced ? "static" : "auto"} data-running="false" aria-label={label}>
      <div ref={stage} className="attention-experiment-stage" role="group" aria-label={label}
        tabIndex={kind === "fixation" ? 0 : undefined}
        onPointerMove={event => api.current.pointer(event)} onPointerLeave={() => api.current.leave()}
        onFocus={event => { if (kind === "fixation" && event.currentTarget.matches(":focus-visible")) api.current.focus(); }}
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) api.current.blur(); }}
        onKeyDown={event => {
          if (kind !== "fixation") return;
          const moves: Record<string, Point> = { ArrowLeft: { x: -0.08, y: 0 }, ArrowRight: { x: 0.08, y: 0 }, ArrowUp: { x: 0, y: -0.08 }, ArrowDown: { x: 0, y: 0.08 } };
          if (moves[event.key]) { event.preventDefault(); api.current.move(moves[event.key].x, moves[event.key].y); }
        }}>
        <canvas ref={canvas} className="attention-experiment-canvas" aria-hidden="true" />
        {kind !== "fixation" && <div className="attention-experiment-targets">
          {(kind === "scanpath" ? scanNodes : aoiRegions).map((item, index) => (
            <button key={index} type="button" data-target={index} aria-pressed="false"
              aria-label={kind === "scanpath" ? (en ? `Visit node ${index + 1}` : `访问节点 ${index + 1}`) : (en ? `Explore AOI ${index + 1}` : `探索兴趣区 ${index + 1}`)}
              className={kind === "scanpath" ? "attention-node-target" : "attention-aoi-target"}
              style={{ left: `${item.x * 100}%`, top: `${item.y * 100}%`, ...(kind === "aoi" ? { width: `${aoiRegions[index].width * 100}%`, height: `${aoiRegions[index].height * 100}%` } : {}) }}
              onPointerDown={event => { pointerType.current = event.pointerType; }}
              onFocus={event => { if (event.currentTarget.matches(":focus-visible")) selectTarget(index, "keyboard"); }}
              onClick={event => selectTarget(index, event.detail === 0 ? "keyboard" : pointerType.current === "mouse" ? "pointer" : "touch")}
              onKeyDown={event => {
                const count = kind === "scanpath" ? scanNodes.length : aoiRegions.length;
                const next = event.key === "Home" ? 0 : event.key === "End" ? count - 1
                  : event.key === "ArrowRight" || event.key === "ArrowDown" ? (index + 1) % count
                    : event.key === "ArrowLeft" || event.key === "ArrowUp" ? (index + count - 1) % count : -1;
                if (next < 0) return;
                event.preventDefault();
                const buttons = event.currentTarget.parentElement?.querySelectorAll("[data-target]");
                (buttons?.[next] as HTMLButtonElement | undefined)?.focus();
                selectTarget(next, "keyboard");
              }}
            />
          ))}
        </div>}
      </div>
      <div className="attention-experiment-readout"><span className="attention-experiment-label">{metric}</span><output ref={readout} className="attention-experiment-value" aria-live="off">{kind === "fixation" ? "0 ms" : kind === "scanpath" ? "00" : "AOI_— · 0%"}</output></div>
      <span ref={sequence} className="attention-experiment-sequence" aria-live="off">—</span>
      <div className="attention-experiment-controls">
        <span ref={modeLabel} className="attention-experiment-mode">{reduced ? (en ? "REDUCED MOTION" : "减少动态") : (en ? "AUTO SIMULATION" : "自动模拟")}</span>
        <button type="button" className="attention-experiment-pause" aria-pressed={paused} disabled={reduced}
          aria-label={paused ? (en ? `Resume ${label.toLowerCase()}` : `继续${label}`) : (en ? `Pause ${label.toLowerCase()}` : `暂停${label}`)}
          onClick={() => { const next = !paused; pausedRef.current = next; setPaused(next); api.current.pause(next); }}>
          {paused || reduced ? <Play size={12} aria-hidden="true" /> : <Pause size={12} aria-hidden="true" />}
          {paused ? (en ? "Resume" : "继续") : (en ? "Pause" : "暂停")}
        </button>
      </div>
    </div>
  );
}
