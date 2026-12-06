import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ArrowRight, Code2, Layers3, Pause, Play, ScanSearch, SlidersHorizontal, Target, Waypoints } from "lucide-react";
import { motion } from "motion/react";
import { useLanguage } from "../context/LanguageContext";
import { useShowcaseMotion } from "../hooks/useShowcaseMotion";
import "./method-track.css";
import { LAB_EASE } from "../lib/labMotion";

interface Phase {
  number: string;
  titleEn: string;
  titleZh: string;
  descriptionEn: string;
  descriptionZh: string;
  keywordsEn: string[];
  keywordsZh: string[];
}

const phases: Phase[] = [
  {
    number: "01",
    titleEn: "Design Problem Framing",
    titleZh: "设计问题拆解",
    descriptionEn: "I break down ambiguous design requirements into concrete use scenarios, target users, core tasks, environmental constraints, and evaluation criteria to clarify the real problem the design needs to solve.",
    descriptionZh: "将模糊的设计需求拆解为具体的使用场景、目标用户、核心任务、环境限制与评价指标，明确设计真正需要解决的问题。",
    keywordsEn: ["Use Scenarios", "User Tasks", "Design Constraints", "Evaluation Criteria"],
    keywordsZh: ["使用场景", "用户任务", "设计约束", "评价指标"],
  },
  {
    number: "02",
    titleEn: "Cross-Domain Case Referencing",
    titleZh: "跨领域案例借鉴",
    descriptionEn: "I look for references from adjacent industries and mature cases, such as automotive HMI, medical devices, industrial control systems, consumer electronics, and app UI, then transfer relevant interaction logic and visual organization methods into the current project.",
    descriptionZh: "从相近行业与成熟案例中寻找参考，例如汽车 HMI、医疗设备、工业控制台、消费电子与 App UI，将可迁移的交互逻辑和视觉组织方式用于当前项目。",
    keywordsEn: ["Case Study", "Benchmarking", "Design Transfer", "Interaction Reference"],
    keywordsZh: ["案例研究", "行业对标", "设计迁移", "交互参考"],
  },
  {
    number: "03",
    titleEn: "Translating Human Factors Needs into Design Variables",
    titleZh: "人因需求转化为设计变量",
    descriptionEn: "I translate human factors needs such as visual attention, task load, operating distance, and information priority into adjustable design variables, including layout regions, component scale, visual encoding, information hierarchy, and spacing density, to guide HMI and UI iterations.",
    descriptionZh: "将视觉注意力、任务负荷、操作距离、信息优先级等人因需求，转化为布局区域、组件尺度、视觉编码、信息层级与间距密度等可调整的设计变量，用于指导 HMI 与 UI 方案迭代。",
    keywordsEn: ["Visual Attention", "Task Load", "Design Variables", "Parameter Space"],
    keywordsZh: ["视觉注意力", "任务负荷", "设计变量", "参数空间"],
  },
  {
    number: "04",
    titleEn: "System Structure & Information Hierarchy",
    titleZh: "系统结构与信息层级梳理",
    descriptionEn: "In complex HMI or UI systems, I organize module relationships, information priority, and user operation paths, ensuring that the design does not only improve local visual appearance but also supports readability, decision efficiency, and continuity of use.",
    descriptionZh: "在复杂 HMI 或 UI 系统中梳理模块关系、信息优先级与用户操作路径，避免只优化局部视觉效果，而忽略整体系统的可读性、判断效率与使用连续性。",
    keywordsEn: ["Module Relationships", "Information Hierarchy", "Operation Paths", "System Structure"],
    keywordsZh: ["模块关系", "信息层级", "操作路径", "系统结构"],
  },
  {
    number: "05",
    titleEn: "Case References & Professional Judgment",
    titleZh: "案例参考与专业判断",
    descriptionEn: "Based on mature references, I combine use context, industry standards, brand character, and aesthetic judgment to select a suitable design language for the project, rather than directly copying visual forms.",
    descriptionZh: "在参考成熟案例的基础上，结合使用场景、行业规范、品牌气质与审美判断，筛选适合当前项目的设计语言，而不是直接照搬视觉形式。",
    keywordsEn: ["Case References", "Industry Standards", "Design Language", "Aesthetic Judgment"],
    keywordsZh: ["案例参考", "行业规范", "设计语言", "审美判断"],
  },
  {
    number: "06",
    titleEn: "AI-Assisted Prototyping & Implementation",
    titleZh: "AI 辅助原型与实现",
    descriptionEn: "Using tools such as Codex, Figma, UE5, Python, and React / Vite, I turn design ideas into UI prototypes, interaction components, simulation scenes, data analysis outputs, and front-end pages more efficiently, improving the speed of iteration and implementation.",
    descriptionZh: "使用 Codex、Figma、UE5、Python 与 React / Vite 等工具，将设计思路快速转化为 UI 原型、交互组件、仿真场景、数据分析结果与前端页面，提高方案迭代和落地效率。",
    keywordsEn: ["Codex", "Figma", "UE5", "Python", "React / Vite"],
    keywordsZh: ["Codex", "Figma", "UE5", "Python", "React / Vite"],
  },
];

const trackLabels = [
  { en: "Frame", zh: "拆解问题", icon: Target },
  { en: "Reference", zh: "参考迁移", icon: ScanSearch },
  { en: "Translate", zh: "转译人因", icon: SlidersHorizontal },
  { en: "Structure", zh: "梳理系统", icon: Waypoints },
  { en: "Evaluate", zh: "专业判断", icon: Layers3 },
  { en: "Build", zh: "原型实现", icon: Code2 },
];

export default function MethodSection() {
  const { language } = useLanguage();
  const en = language === "en";
  const { host, running, paused, reduced, togglePaused } = useShowcaseMotion<HTMLElement>();
  const [active, setActive] = useState<number | null>(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const instance = useId();
  const markerId = `${instance}-method-marker`;
  const selected = active === null ? "—" : phases[active].number;
  const transition = { duration: reduced ? 0 : 0.45, ease: LAB_EASE };
  const labels = en ? {
    badge: "DESIGN PROCESS / SIX PHASES",
    title: "From problem framing",
    titleAccent: "to design implementation.",
    description: "I usually begin by breaking down design problems into specific use scenarios, user tasks, environmental constraints, and evaluation criteria. I then combine human factors research, case references, design-variable modeling, and AI-assisted tools to support iterative design development. This process is mainly applied to complex HMI, UI/UX, industrial interface, and interaction prototype design.",
    guide: "Explore a phase",
    desktopHint: "HOVER OR SELECT",
    mobileHint: "TAP TO EXPAND",
    selected: "SELECTED PHASE",
    pause: "Pause scan",
    play: "Resume scan",
    reduced: "Reduced motion enabled",
    tools: "METHODS & TOOLS",
    track: "Six-stage design process",
    phase: "PHASE",
    flow: ["Human context", "Research evidence", "Design variables", "Working prototypes"],
  } : {
    badge: "设计流程 / 六个阶段",
    title: "从问题拆解到",
    titleAccent: "设计实现的流程。",
    description: "我习惯先把设计问题拆解为具体的使用场景、用户任务、环境限制与评价指标，再结合人因研究、案例参考、设计变量建模与 AI 工具推进方案迭代。这个流程主要服务于复杂 HMI、UI/UX、工业产品界面与交互原型设计。",
    guide: "探索一个阶段",
    desktopHint: "悬停或点击选择",
    mobileHint: "轻触展开",
    selected: "当前阶段",
    pause: "暂停扫描",
    play: "继续扫描",
    reduced: "已启用减少动态效果",
    tools: "方法与工具",
    track: "六阶段设计流程",
    phase: "阶段",
    flow: ["人的使用情境", "研究证据", "设计变量", "可体验的原型"],
  };

  const activateFromPointer = (index: number, event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType !== "mouse" || !window.matchMedia("(min-width: 900px) and (hover: hover) and (pointer: fine)").matches) return;
    const focused = document.activeElement;
    // A passing pointer must not replace the stage being explored with a keyboard.
    if (focused !== event.currentTarget && buttons.current.some(button => button === focused) && focused?.matches(":focus-visible")) return;
    setActive(index);
  };

  const selectFromClick = (index: number) => {
    const mobile = window.matchMedia("(max-width: 899px)").matches;
    setActive(current => mobile && current === index ? null : index);
  };

  const navigateTrack = (index: number, event: KeyboardEvent<HTMLButtonElement>) => {
    let next = index;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % phases.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + phases.length) % phases.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = phases.length - 1;
    else return;
    event.preventDefault();
    buttons.current[next]?.focus({ preventScroll: true });
    setActive(next);
  };

  return (
    <section id="method" ref={host} className="method-lab" data-running={running} aria-labelledby={`${instance}-title`}>
      <div className="section-width method-lab-inner">
        <div className="method-lab-heading">
          <div>
            <p className="method-lab-eyebrow"><span aria-hidden="true">+</span> {labels.badge}</p>
            <h2 id={`${instance}-title`}>{labels.title}<br /><em>{labels.titleAccent}</em></h2>
          </div>
          <p className="method-lab-description">{labels.description}</p>
        </div>

        <div className="method-lab-console">
          <div className="method-track-topline">
            <span><span className="method-track-status" aria-hidden="true" />{labels.guide}</span>
            <span className="method-track-hint method-track-hint-desktop">{labels.desktopHint}</span>
            <span className="method-track-hint method-track-hint-mobile">{labels.mobileHint}</span>
            <span className="method-track-readout">{labels.selected} <b>{selected} / 06</b></span>
            <button className="method-track-pause" type="button" onClick={togglePaused} disabled={reduced} aria-pressed={paused} aria-label={reduced ? labels.reduced : paused ? labels.play : labels.pause} title={reduced ? labels.reduced : paused ? labels.play : labels.pause}>
              {paused || reduced ? <Play size={13} /> : <Pause size={13} />}
            </button>
          </div>
          <div className="method-track-progress" aria-hidden="true">
            <motion.span className="method-track-progress-fill" initial={false} animate={{ width: `${active === null ? 0 : (active + 1) / phases.length * 100}%` }} transition={transition} />
            <i className="method-track-scan" />
          </div>

          <ol className="method-track" aria-label={labels.track}>
            {phases.map((phase, index) => {
              const isActive = active === index;
              const Icon = trackLabels[index].icon;
              const title = en ? phase.titleEn : phase.titleZh;
              const triggerId = `${instance}-phase-${phase.number}`;
              const panelId = `${instance}-panel-${phase.number}`;
              return (
                <li key={phase.number} className="method-phase" data-active={isActive}>
                  <h3 className="method-phase-heading">
                    <button
                      ref={button => { buttons.current[index] = button; }}
                      id={triggerId}
                      type="button"
                      className="method-phase-trigger"
                      aria-expanded={isActive}
                      aria-controls={panelId}
                      onPointerEnter={event => activateFromPointer(index, event)}
                      onClick={() => selectFromClick(index)}
                      onKeyDown={event => navigateTrack(index, event)}
                    >
                      {isActive && <motion.span className="method-phase-marker" layoutId={markerId} transition={transition} aria-hidden="true" />}
                      <span className="method-phase-number"><span lang="en">PHASE {phase.number}</span><Icon size={16} aria-hidden="true" /></span>
                      <span className="method-phase-short-title">{en ? trackLabels[index].en : trackLabels[index].zh}</span>
                      <span className="method-phase-toggle" aria-hidden="true">{isActive ? "−" : "+"}</span>
                    </button>
                  </h3>
                  <div id={panelId} className="method-phase-panel" role="region" aria-labelledby={triggerId} hidden={!isActive}>
                    <motion.div className="method-phase-content" initial={false} animate={{ opacity: isActive ? 1 : 0, y: isActive || reduced ? 0 : 8 }} transition={{ duration: reduced ? 0 : .3, ease: LAB_EASE }}>
                      <div className="method-phase-coordinate" aria-hidden="true">
                        <span>{labels.phase} / 06</span>
                        <strong>{phase.number}</strong>
                        <div><i /><i /><i /><i /><i /><i /></div>
                        <span>{en ? trackLabels[index].en.toUpperCase() : trackLabels[index].zh}</span>
                      </div>
                      <div className="method-phase-copy">
                        <h4>{title}</h4>
                        <p>{en ? phase.descriptionEn : phase.descriptionZh}</p>
                        <div className="method-phase-tools">
                          <span>{labels.tools}</span>
                          <ul>{(en ? phase.keywordsEn : phase.keywordsZh).map(keyword => <li key={keyword}>{keyword}</li>)}</ul>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                </li>
              );
            })}
          </ol>
          <div className="method-lab-flow" aria-label={en ? "From context to prototype" : "从情境到原型"}>
            {labels.flow.map((label, index) => <span key={label}><b>{label}</b>{index < labels.flow.length - 1 && <ArrowRight size={13} aria-hidden="true" />}</span>)}
          </div>
        </div>
      </div>
    </section>
  );
}
