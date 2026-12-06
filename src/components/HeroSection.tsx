import { lazy, Suspense, useState } from "react";
import { ArrowDown, ArrowUpRight, Download, Pause, Play, ScanEye } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useLanguage } from "../context/LanguageContext";
import { assetUrl } from "../lib/assetUrl";
import AttentionHeatmap from "./AttentionHeatmap";

const AttentionScene = lazy(() => import("./AttentionScene"));

export default function HeroSection() {
  const { language } = useLanguage();
  const reducedMotion = useReducedMotion();
  const [mode, setMode] = useState<"scanpath" | "field">("scanpath");
  const [paused, setPaused] = useState(false);
  const en = language === "en";
  const frozen = paused || !!reducedMotion;

  return (
    <section className="attention-hero" id="home" aria-labelledby="hero-title">
      <Suspense fallback={null}><AttentionScene mode={mode} paused={frozen} /></Suspense>
      <AttentionHeatmap paused={frozen} />
      <div className="hero-grid" aria-hidden="true" />
      <div className="hero-topline mono-label">
        <span><span className="status-dot" /> HUMAN FACTORS / DESIGN RESEARCH</span>
        <span className="hero-edition">PORTFOLIO &nbsp; 2026</span>
      </div>
      <div className="attention-hero-copy">
        <p className="hero-signature">HAYDEN <span>/ {en ? "TAN DEHAI" : "谭德海"}</span></p>
        <h1 id="hero-title">{en ? <>Human factors.<br /><span>Human futures.</span></> : <>人因研究<br /><span>驱动设计。</span></>}</h1>
        <p className="hero-thesis">{en ? "Understand attention. Design for people." : "看见注意力，理解人与设计。"}</p>
        <p className="hero-intro">{en ? "From eye-tracking experiments to intelligent interfaces, I turn evidence about human perception into considered design." : "从眼动实验到智能界面，将人的感知、认知与行为，转化为有依据的设计。"}</p>
        <div className="hero-actions">
          <a href="#projects" className="hero-primary-link">{en ? "Explore the work" : "探索设计项目"}<ArrowUpRight size={19} /></a>
          <a href={assetUrl("/resume-hayden.pdf")} target="_blank" rel="noopener noreferrer" className="hero-resume" aria-label={en ? "Download resume" : "下载简历"} title={en ? "Download resume" : "下载简历"}><Download size={18} /></a>
        </div>
      </div>
      <div className="eye-annotation annotation-top" aria-hidden="true"><span>01</span> VISUAL PERCEPTION</div>
      <div className="eye-annotation annotation-bottom" aria-hidden="true"><span className="annotation-line" /> ATTENTION IS A DESIGN MATERIAL</div>
      <div className="hero-controls">
        <div className="scene-mode" role="group" aria-label={en ? "Visualization mode" : "可视化模式"}>
          <button type="button" aria-pressed={mode === "scanpath"} onClick={() => setMode("scanpath")}><ScanEye size={15} />{en ? "Scanpath" : "注视轨迹"}</button>
          <button type="button" aria-pressed={mode === "field"} onClick={() => setMode("field")}>{en ? "Attention field" : "注意力场"}</button>
        </div>
        <button type="button" className="scene-pause" disabled={!!reducedMotion} onClick={() => setPaused(!paused)} aria-label={frozen ? (en ? "Play animation" : "播放动画") : (en ? "Pause animation" : "暂停动画")} title={reducedMotion ? (en ? "Reduced motion enabled" : "已启用减少动态效果") : frozen ? (en ? "Play animation" : "播放动画") : (en ? "Pause animation" : "暂停动画")}>{frozen ? <Play size={15} /> : <Pause size={15} />}</button>
      </div>
      <div className="hero-bottomline mono-label">
        <a href="#research"><ArrowDown size={16} /><span>{en ? "FROM PERCEPTION TO DESIGN" : "从感知出发"}</span></a>
        <span className="simulation-label">{en ? "POINTER SIMULATION / NO EYE DATA COLLECTED" : "鼠标热力模拟 / 不采集眼动数据"}</span>
      </div>
    </section>
  );
}
