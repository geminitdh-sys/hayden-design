import { Component, useCallback, useEffect, useState, type ComponentType, type ReactNode } from "react";
import { ArrowDown, ArrowUpRight, Pause, Play, RotateCw } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useLanguage } from "../context/LanguageContext";
import { PROJECTS } from "../lib/portrait/projectGalleryConfig";
import type { PortraitSceneProps } from "./PortraitScene";
import "./portrait-hero.css";

// Keep the loader and text painted while the renderer downloads. Mount the
// scene immediately on resolution, without a Suspense fallback reveal delay.
function StreamingPortrait(props: PortraitSceneProps) {
  const [Scene, setScene] = useState<ComponentType<PortraitSceneProps> | null>(null);
  const { onError } = props;
  useEffect(() => {
    let active = true;
    import("./PortraitScene").then(
      module => { if (active) setScene(() => module.default); },
      () => { if (active) onError(); },
    );
    return () => { active = false; };
  }, [onError]);
  return Scene ? <Scene {...props} /> : null;
}
const ringDots = Array.from({ length: 96 }, (_, index) => {
  const angle = index / 96 * Math.PI * 2 - Math.PI / 2;
  return { x: (92 * Math.cos(angle)).toFixed(2), y: (92 * Math.sin(angle)).toFixed(2) };
});

/** A failed WebGL chunk must not take the portfolio below it offline. */
class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  declare props: { children: ReactNode; onError: () => void };
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function HeroSection() {
  const { language } = useLanguage();
  const reducedMotion = !!useReducedMotion();
  const [phase, setPhase] = useState<"loading" | "ready" | "error">("loading");
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const en = language === "en";
  const onProgress = useCallback((value: number) => setProgress(value), []);
  const onReady = useCallback(() => setPhase("ready"), []);
  const onError = useCallback(() => setPhase("error"), []);
  const percent = Math.round(progress * 100);

  const retry = () => {
    setProgress(0);
    setPhase("loading");
    setAttempt(value => value + 1);
  };

  return (
    <section id="home" className="attention-hero portrait-hero" data-phase={phase} data-paused={paused} data-reduced-motion={reducedMotion} aria-labelledby="hero-title">
      <SceneBoundary key={attempt} onError={onError}>
        <StreamingPortrait paused={paused} reducedMotion={reducedMotion} language={language} onProgress={onProgress} onReady={onReady} onError={onError} />
      </SceneBoundary>
      <div className="portrait-grain" aria-hidden="true" />
      <div className="portrait-loader" aria-hidden={phase === "ready"}>
        <div className="portrait-progress" role={phase === "error" ? "status" : "progressbar"}
          aria-label={en ? "Loading the dots" : "正在加载粒子肖像"}
          aria-valuemin={phase === "error" ? undefined : 0} aria-valuemax={phase === "error" ? undefined : 100}
          aria-valuenow={phase === "error" ? undefined : percent} aria-valuetext={phase === "error" ? undefined : `${percent}%`}>
          <svg className="portrait-ring" viewBox="-110 -110 220 220" aria-hidden="true">
            {ringDots.map((dot, index) => <circle key={index} cx={dot.x} cy={dot.y} r="1.6" data-on={index / 96 < progress ? "" : undefined} />)}
          </svg>
          <span className="portrait-counter">{phase === "error" ? (en ? "Could not load" : "暂时无法加载") : String(percent).padStart(3, "0")}</span>
          <span className="portrait-loading-label">{phase === "error" ? (en ? "Refresh to try again" : "重试以重新加载") : (en ? "66,000 DOTS" : "66,000 粒子")}</span>
        </div>
        {phase === "error" && <button type="button" className="portrait-retry" onClick={retry}><RotateCw size={13} />{en ? "Retry" : "重新加载"}</button>}
      </div>
      <a className="portrait-signature" href="#home" aria-label={en ? "Hayden, home" : "Hayden，返回首页"}>Hayden.</a>
      <h1 className="portrait-name" id="hero-title">Hayden <span>{en ? "Tan Dehai" : "谭德海"}</span></h1>
      <p className="portrait-tagline">{en ? "Human factors. Considered design." : "以人因，定义交互。"}</p>
      <p className="portrait-hint">{en ? "Move the light" : "移动光，感知注意力"}</p>
      <p className="sr-only">{en ? "An interactive male digital sculpture, drawn with 66,000 particles. Move your pointer to illuminate the sculpture. This is visual artwork, not a portrait of Hayden or eye-tracking data." : "由 66,000 个粒子组成的男性数字雕像。移动指针可照亮雕像。这是一件交互视觉作品，并非 Hayden 本人肖像，也不采集眼动数据。"}</p>
      <a className="portrait-work-link" href="#projects">{en ? "Explore the work" : "探索设计项目"}<ArrowUpRight size={15} /></a>
      <nav className="portrait-gallery-access" aria-label={en ? "Portrait project gallery" : "首屏项目画廊"}>
        {PROJECTS.map(project => <a key={project.id} href={project.href}>{project.code} // {en ? project.title : project.titleZh}<ArrowUpRight size={14} /></a>)}
      </nav>
      <div className="portrait-tools">
        <a className="portrait-scroll" href="#projects" aria-label={en ? "Scroll to the project gallery" : "向下探索作品画廊"}><ArrowDown size={16} /></a>
        <button className="portrait-pause" type="button" disabled={reducedMotion || phase !== "ready"} aria-pressed={paused || reducedMotion}
          aria-label={reducedMotion ? (en ? "Reduced motion enabled" : "已启用减少动态效果") : paused ? (en ? "Resume animation" : "继续动画") : (en ? "Pause animation" : "暂停动画")}
          title={reducedMotion ? (en ? "Reduced motion enabled" : "已启用减少动态效果") : paused ? (en ? "Resume animation" : "继续动画") : (en ? "Pause animation" : "暂停动画")}
          onClick={() => setPaused(value => !value)}>{paused || reducedMotion ? <Play size={14} /> : <Pause size={14} />}</button>
      </div>
    </section>
  );
}
