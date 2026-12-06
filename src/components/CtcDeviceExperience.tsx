import { useEffect, useId, useState } from "react";
import { ArrowRight, Box, Check, ChevronRight, CircleDot, Layers3, Pause, Play, RotateCcw } from "lucide-react";
import { useShowcaseMotion } from "../hooks/useShowcaseMotion";
import "./ctc-device-experience.css";

const stages = [
  { code: "LOAD", title: ["置入样本", "Load sample"], short: ["置样", "Load"], description: ["高频操作集中在正面，让样本入口与操作提示一眼可见。", "Keep frequent tasks at the front, with a visible sample entry and clear next action."], focus: ["前置操作入口", "Front-facing access"] },
  { code: "ENRICH", title: ["富集进行中", "Enrichment"], short: ["富集", "Enrich"], description: ["将当前步骤、设备状态与下一步操作放在同一条信息路径上。", "Connect the current step, equipment status, and next action in one readable flow."], focus: ["运行状态可见", "Visible system status"] },
  { code: "STAIN", title: ["染色进行中", "Staining"], short: ["染色", "Stain"], description: ["用连续的阶段反馈，帮助操作者理解设备正在做什么。", "Use continuous stage feedback to make the equipment’s current activity understandable."], focus: ["连续阶段反馈", "Continuous feedback"] },
  { code: "REVIEW", title: ["记录与后续操作", "Ready to review"], short: ["记录", "Review"], description: ["结束状态明确收束到取样与查看记录，让后续操作有迹可循。", "Bring the completed workflow to sample retrieval and record review, with a clear next step."], focus: ["明确后续操作", "A clear next action"] },
];

function DeviceIllustration({ stage, expanded, gradient }: { stage: number; expanded: boolean; gradient: string }) {
  return <svg className="ctc-device-svg" viewBox="65 62 575 475" aria-hidden="true">
    <defs>
      <linearGradient id={`${gradient}-face`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#ffffff" /><stop offset="1" stopColor="#d5e3e8" /></linearGradient>
      <linearGradient id={`${gradient}-side`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#c5d9e1" /><stop offset="1" stopColor="#93b4c4" /></linearGradient>
      <linearGradient id={`${gradient}-glass`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#c4e3e8" stopOpacity=".9" /><stop offset=".5" stopColor="#e4f7fa" stopOpacity=".45" /><stop offset="1" stopColor="#81b9cc" stopOpacity=".6" /></linearGradient>
      <linearGradient id={`${gradient}-shadow`}><stop stopColor="#5e8199" stopOpacity="0" /><stop offset=".45" stopColor="#5e8199" stopOpacity=".2" /><stop offset="1" stopColor="#5e8199" stopOpacity="0" /></linearGradient>
    </defs>
    <g className="ctc-ground">
      <path d="M85 442 L360 287 L624 429 L350 524 Z" fill="none" stroke="#c7dbe3" strokeDasharray="3 7" />
      <path d="M150 474 L427 315 M225 511 L502 352 M114 420 L386 563 M191 376 L566 577" fill="none" stroke="#c9dde4" strokeWidth=".6" />
      <ellipse cx="350" cy="466" rx="235" ry="41" fill={`url(#${gradient}-shadow)`} />
    </g>
    <g transform="translate(-20 40) scale(1.08 .91)">
    <g className="ctc-device-body">
      <path d="M142 175 L232 123 L530 123 L440 175 Z" fill="#edf5f7" stroke="#b2cbd5" />
      <path d="M440 175 L530 123 L530 411 L440 463 Z" fill={`url(#${gradient}-side)`} stroke="#9dbbc8" />
      <path d="M142 175 H440 V449 Q440 463 426 463 H156 Q142 463 142 449 Z" fill={`url(#${gradient}-face)`} stroke="#b1cbd6" />
      <path d="M157 463 V476 H185 V463 M399 463 V476 H425 V463" fill="#7098ab" />
      <path d="M440 449 L530 397 V411 L440 463 Z" fill="#648b9d" />
      <path d="M155 451 H427" stroke="#8fb4c1" strokeWidth="3" />
      <path d="M150 180 H433" stroke="#fff" strokeWidth="2" />
      <rect x="156" y="197" width="185" height="237" rx="27" fill="#72b7b3" stroke="#6ba9aa" />
      <rect x="167" y="208" width="163" height="215" rx="20" fill="#d7e9ed" stroke="#8bb7be" />
      <path d="M179 391 H320 M179 399 H320" stroke="#9abac5" />
      <g transform="translate(55 65) scale(.65 1)"><g className="ctc-fluid-system" data-stage={stage}>
        <path className="ctc-tube-back" d="M201 293 V238 H274 V286 H333 V240 H382 V294" />
        <path className="ctc-tube-flow" d="M201 293 V238 H274 V286 H333 V240 H382 V294" />
        <rect x="186" y="263" width="30" height="47" rx="6" fill="#f7fbfc" stroke="#81acba" />
        <path d="M190 286 H212 V304 Q212 307 208 307 H194 Q190 307 190 303 Z" fill="#7db5c5" opacity=".65" />
        <rect x="261" y="260" width="26" height="50" rx="5" fill="#f7fbfc" stroke="#81acba" />
        <path d="M265 284 H283 V304 Q283 307 279 307 H269 Q265 307 265 303 Z" fill={stage === 2 ? "#9b9cc7" : "#6baec3"} opacity=".7" />
        <rect x="320" y="263" width="26" height="47" rx="5" fill="#f7fbfc" stroke="#81acba" />
        <path d="M324 282 H342 V304 Q342 307 338 307 H328 Q324 307 324 303 Z" fill="#aaa9ce" opacity=".7" />
        <rect x="367" y="266" width="30" height="44" rx="5" fill="#f7fbfc" stroke="#81acba" />
        <path d="M371 290 H393 V303 Q393 307 389 307 H375 Q371 307 371 303 Z" fill="#7db5c5" opacity=".6" />
        <circle className="ctc-process-ring" cx={stage === 2 ? "333" : "274"} cy="285" r="28" fill="none" stroke={stage === 2 ? "#8584bd" : "#3493ad"} strokeWidth="1" />
      </g></g>
      <rect className="ctc-status-strip" x="350" y="300" width="75" height="3" rx="1.5" fill={stage === 3 ? "#59a997" : "#4b9ab5"} />
      <g className="ctc-device-screen">
        <path d="M350 195 Q350 188 357 188 H419 Q429 188 429 199 V285 Q429 295 420 295 H358 Q350 295 350 287 Z" fill="#73b5b3" />
        <rect x="355" y="202" width="69" height="81" rx="6" fill="#173e50" />
        <text x="363" y="216" fill="#c4e2e9" fontSize="5">CTC / {stages[stage].code}</text>
        <circle cx="376" cy="239" r="11" fill="none" stroke="#508b9d" strokeWidth="2" />
        <path d="M376 228 A11 11 0 0 1 387 239" fill="none" stroke="#a0ddd1" strokeWidth="2" />
        <text x="376" y="242" textAnchor="middle" fill="#d3ece9" fontSize="8">{stage + 1}</text>
        <path d="M395 232 H415 M395 240 H410 M395 248 H414" stroke="#75a6b4" strokeWidth="1.5" />
        <path d="M363 262 H415" stroke="#527c8b" strokeWidth="3" strokeLinecap="round" />
        <path d={`M363 262 H${363 + (stage + 1) * 13}`} stroke="#95d3db" strokeWidth="3" strokeLinecap="round" />
        <circle cx="364" cy="273" r="1.5" fill="#96dcc8" /><path d="M370 273 H399" stroke="#83adba" strokeWidth="1" />
      </g>
      <rect x="354" y="326" width="70" height="107" rx="8" fill="#edf5f7" stroke="#b3cdd6" /><path d="M415 364 V391" stroke="#6ca9a9" strokeWidth="4" strokeLinecap="round" />
      <text x="387" y="383" textAnchor="middle" fontSize="5.5" fill="#6d929f">SERVICE</text>
      <text x="166" y="190" fill="#6e93a3" fontSize="6" letterSpacing="1.3">CTC · TASK-CENTERED DESIGN</text>
      <g className="ctc-sample-drawer" data-open={stage === 0 || expanded}>
        <path d="M177 403 L203 385 H323 V410 L296 430 H177 Z" fill="#b7d0da" stroke="#9bbbc9" />
        <path d="M177 403 L203 385 H323 L296 403 Z" fill="#d7e7ec" stroke="#abc5ce" />
        <rect x="176" y="403" width="122" height="28" rx="4" fill="#eaf3f6" stroke="#a9c4d0" />
        <rect x="219" y="414" width="38" height="4" rx="2" fill="#7f9eac" />
        <circle cx="282" cy="418" r="2" fill={stage === 0 ? "#4c9c9b" : "#adc7d2"} />
      </g>
    </g>
    <g className="ctc-service-panel">
      <path d="M452 194 L518 156 V390 L452 428 Z" fill="#bed4de" stroke="#83a9ba" />
      <path d="M460 207 L510 178 V370 L460 399 Z" fill="#afcad7" stroke="#a0becc" />
      <path d="M493 226 V261" stroke="#6f96a9" strokeWidth="4" strokeLinecap="round" />
      {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M464 ${304 + i * 9} L500 ${283 + i * 9}`} stroke="#83a9bb" strokeWidth="2" />)}
    </g>
    <g className="ctc-glass-cover">
      <path d="M160 205 L250 153 H418 L328 205 Z" fill={`url(#${gradient}-glass)`} stroke="#80aebb" opacity=".68" />
      <rect x="164" y="205" width="169" height="219" rx="22" fill={`url(#${gradient}-glass)`} stroke="#93bdca" opacity=".4" />
      <path d="M177 220 H197 L302 409 H282 Z M217 220 H228 L323 393 V409 Z" fill="#fff" opacity=".25" />
      <path d="M183 211 H313" stroke="#f4fdff" strokeWidth="2" opacity=".9" />
    </g>
    <g className="ctc-explode-guides"><path d="M164 147 V202 M333 147 V202 M523 192 L563 170 M523 392 L563 370" fill="none" stroke="#7aa7b8" strokeDasharray="4 5" /></g>
    <g className="ctc-device-callout" data-stage={stage}>
      <circle cx={stage === 0 ? "237" : stage === 3 ? "389" : stage === 2 ? "271" : "233"} cy={stage === 0 ? "423" : stage === 3 ? "243" : "350"} r="8" fill="#fff" stroke="#32859e" strokeWidth="2" />
      <circle cx={stage === 0 ? "237" : stage === 3 ? "389" : stage === 2 ? "271" : "233"} cy={stage === 0 ? "423" : stage === 3 ? "243" : "350"} r="3" fill="#32859e" />
    </g>
    </g>
  </svg>;
}

export default function CtcDeviceExperience({ en }: { en: boolean }) {
  const { host, running, paused, reduced, togglePaused } = useShowcaseMotion<HTMLDivElement>();
  const gradient = useId().replace(/:/g, "");
  const [stage, setStage] = useState(1);
  const [expanded, setExpanded] = useState(false);
  const [autoplay, setAutoplay] = useState(true);
  const language = en ? 1 : 0;

  useEffect(() => {
    if (!running || !autoplay || expanded) return;
    const timer = window.setInterval(() => setStage(value => (value + 1) % stages.length), 4200);
    return () => window.clearInterval(timer);
  }, [running, autoplay, expanded]);

  function chooseStage(index: number) { setStage(index); setExpanded(false); setAutoplay(false); }
  function chooseView(value: boolean) { setExpanded(value); if (value) setAutoplay(false); }

  return <div className="ctc-experience" ref={host} data-running={running} data-expanded={expanded} data-stage={stage} role="region" aria-label={en ? "Interactive CTC equipment design" : "CTC 设备设计交互演示"}>
    <div className="ctc-topline"><span><Box size={17} />CTC / HUMAN-CENTERED EQUIPMENT</span><span>{en ? "PRODUCT & INTERFACE" : "产品 × 界面"}</span></div>
    <div className="ctc-heading"><div><span className="ctc-kicker">PRECISION, MADE APPROACHABLE</span><h4>{en ? <>Complex equipment.<br /><em>Clear interactions.</em></> : <>复杂设备，<em>清晰操作。</em></>}</h4><p>{en ? "A clearer relationship between people, process, and equipment." : "从设备结构到交互反馈，让每一步操作都有清晰回应。"}</p></div><span className="ctc-heading-mark">CTC<span>DESIGN STUDY</span></span></div>

    <div className="ctc-main">
      <div className="ctc-product-area">
        <div className="ctc-view-switch" role="group" aria-label={en ? "Device view" : "设备视图"}><button type="button" aria-pressed={!expanded} onClick={() => chooseView(false)}><CircleDot size={14} />{en ? "Operation" : "操作视图"}</button><button type="button" aria-pressed={expanded} onClick={() => chooseView(true)}><Layers3 size={14} />{en ? "Structure" : "结构展开"}</button></div>
        <div className="ctc-device-stage"><span className="ctc-figure-note">{expanded ? (en ? "ACCESS, BY DESIGN" : "让维护退出核心操作区") : (en ? "EVERY TOUCHPOINT HAS A PURPOSE" : "每个触点，都回应一项任务")}</span><DeviceIllustration stage={stage} expanded={expanded} gradient={gradient} /><div className="ctc-device-caption"><span><i />{expanded ? (en ? "Separate service access" : "独立维护通道") : stages[stage].focus[language]}</span><span>{expanded ? "STRUCTURE" : "WORKFLOW"} / CTC</span></div></div>
        <div className="ctc-design-principles"><span><b>{en ? "Front" : "正面"}</b>{en ? "Frequent tasks" : "高频操作"}</span><i /><span><b>{en ? "Side" : "侧面"}</b>{en ? "Service access" : "独立维护"}</span><i /><span><b>{en ? "Screen" : "界面"}</b>{en ? "Clear feedback" : "清晰反馈"}</span></div>
      </div>

      <div className="ctc-workflow">
        <div className="ctc-workflow-heading"><span>{en ? "KEY INTERACTION MOMENTS" : "关键交互节点"}</span><span>{expanded ? "—" : `${String(stage + 1).padStart(2, "0")} / 04`}</span></div>
        <div className="ctc-stage-buttons" role="group" aria-label={en ? "Workflow steps" : "操作流程步骤"}>{stages.map((item, index) => <button type="button" key={item.code} aria-pressed={!expanded && stage === index} onClick={() => chooseStage(index)}><span className="ctc-step-number">{!expanded && index < stage ? <Check size={14} /> : String(index + 1).padStart(2, "0")}</span><span>{item.short[language]}</span><ChevronRight size={13} /></button>)}</div>
        <div className="ctc-current-task" aria-live="polite"><span className="ctc-task-code">{expanded ? "SERVICE ACCESS" : stages[stage].code}</span><h5>{expanded ? (en ? "Space for maintenance." : "维护，也有自己的路径。") : stages[stage].title[language]}</h5><p>{expanded ? (en ? "An independent side panel separates service tasks from the primary working area. Open structure makes access visible." : "将低频维护入口移向侧面，与正面的高频操作分离。展开设备结构，看见更清楚的维护路径。") : stages[stage].description[language]}</p></div>
        <div className="ctc-progress-area"><div className="ctc-progress-label"><span>{expanded ? (en ? "SERVICE VIEW" : "结构查看") : (en ? "SELECTED TOUCHPOINTS" : "关键节点概览")}</span><span>{expanded ? (en ? "Expanded" : "已展开") : (en ? `Moment ${stage + 1}` : `节点 ${stage + 1}`)}</span></div><div className="ctc-progress-track">{stages.map((item, index) => <i key={item.code} className={!expanded && index <= stage ? "ctc-progress-complete" : ""} />)}</div></div>
        <button type="button" className="ctc-next-step" onClick={() => chooseStage(expanded ? stage : (stage + 1) % stages.length)}>{expanded ? (en ? "Return to workflow" : "返回操作流程") : stage === 3 ? (en ? "Explore again" : "重新体验") : (en ? "Explore next step" : "体验下一步")}{stage === 3 ? <RotateCcw size={16} /> : <ArrowRight size={16} />}</button>
      </div>
    </div>

    <div className="ctc-bottomline"><p>{en ? "Design illustration · Selected interaction moments, not a complete experimental procedure." : "设计交互示意 · 选取关键操作节点，不代表完整实验流程。"}</p><div><button className="ctc-autoplay" type="button" aria-pressed={autoplay && !expanded} disabled={!!reduced} onClick={() => { setExpanded(false); setAutoplay(value => !value); }}><RotateCcw size={13} />{autoplay && !expanded ? (en ? "Auto walkthrough" : "连续演示") : (en ? "Play walkthrough" : "播放流程")}</button><button className="ctc-pause" type="button" aria-pressed={paused || !!reduced} disabled={!!reduced} onClick={togglePaused}>{paused || reduced ? <Play size={13} /> : <Pause size={13} />}{reduced ? (en ? "Reduced motion" : "减少动态") : paused ? (en ? "Resume" : "继续") : (en ? "Pause" : "暂停")}</button></div></div>
  </div>;
}
