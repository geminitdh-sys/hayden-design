import { useId, useState, type CSSProperties } from "react";
import { Flame, Hand, Pause, Play, Refrigerator, Sparkles, Wind } from "lucide-react";
import { useShowcaseMotion } from "../hooks/useShowcaseMotion";
import "./haier-experience.css";

type Appliance = "fridge" | "cooktop" | "hood";

const appliances = [
  { id: "fridge" as const, icon: Refrigerator, zh: "冰箱", en: "Refrigerator", actionZh: "收藏风味", actionEn: "Keep a flavor" },
  { id: "cooktop" as const, icon: Flame, zh: "灶台", en: "Cooktop", actionZh: "亲手烹饪", actionEn: "Shape the heat" },
  { id: "hood" as const, icon: Wind, zh: "烟机", en: "Range hood", actionZh: "感知变化", actionEn: "Sense the air" },
];

const stories = {
  fridge: { label: "FLAVOR MEMORY", titleZh: "打开一段，熟悉的味道。", titleEn: "Open a familiar flavor.", bodyZh: "把食材与记忆连接。打开冰箱，让一次熟悉的烹饪成为下一餐的灵感。", bodyEn: "Connect ingredients with memories. Open the refrigerator to rediscover the inspiration for your next meal.", hintZh: "轻触开门，唤起风味记忆", hintEn: "Open the door to recall a flavor" },
  cooktop: { label: "HANDS-ON COOKING", titleZh: "好味道，有你的参与。", titleEn: "Good flavor needs your touch.", bodyZh: "转动旋钮，感受火候与蒸汽的回应。把选择留在手边，让烹饪保持参与感。", bodyEn: "Turn the dial and watch heat and steam respond. Keep decisions within reach, and stay part of the cooking.", hintZh: "拖动旋钮，感受火候变化", hintEn: "Move the dial to explore the heat" },
  hood: { label: "RESPONSIVE ATMOSPHERE", titleZh: "让环境，回应你的动作。", titleEn: "Let the room respond.", bodyZh: "空气流动成为可感知的反馈。调整风量，让设备自然融入正在发生的烹饪。", bodyEn: "Make airflow a visible response. Adjust its intensity and let the appliance become part of the cooking rhythm.", hintZh: "调整风量，观察气流反馈", hintEn: "Adjust the airflow and see it respond" },
};

function KitchenScene({ appliance, open, heat, airflow, en, sceneId }: { appliance: Appliance; open: boolean; heat: number; airflow: number; en: boolean; sceneId: string }) {
  return <div className="haier-kitchen" data-appliance={appliance} data-open={open} style={{ "--haier-heat": heat / 100, "--haier-airflow": airflow / 100, "--haier-steam-speed": `${4.2 - heat / 35}s`, "--haier-air-speed": `${4.2 - airflow / 35}s` } as CSSProperties}>
    <div className="haier-scene-orbit haier-scene-orbit-one" aria-hidden="true" /><div className="haier-scene-orbit haier-scene-orbit-two" aria-hidden="true" />
    <svg className="haier-kitchen-drawing" viewBox="0 0 720 490" role="img" aria-label={en ? "Interactive kitchen concept with a refrigerator, cooktop, and range hood" : "冰箱、灶台与烟机的动态厨房概念示意"}>
      <defs>
        <linearGradient id={`${sceneId}-metal`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#5d6560" /><stop offset=".4" stopColor="#313c37" /><stop offset="1" stopColor="#1b2823" /></linearGradient>
        <linearGradient id={`${sceneId}-door`} x1="0" y1="0" x2="1" y2="0"><stop stopColor="#2f3933" /><stop offset=".5" stopColor="#465048" /><stop offset="1" stopColor="#28352e" /></linearGradient>
        <linearGradient id={`${sceneId}-counter`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#788279" /><stop offset="1" stopColor="#36443b" /></linearGradient>
        <linearGradient id={`${sceneId}-interior`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#ffe0a0" /><stop offset="1" stopColor="#b47740" /></linearGradient>
        <radialGradient id={`${sceneId}-warm`}><stop stopColor="#fca567" stopOpacity=".7" /><stop offset=".45" stopColor="#ee9758" stopOpacity=".18" /><stop offset="1" stopColor="#ee9758" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${sceneId}-pot`} x1="0" y1="0" x2="1" y2="0"><stop stopColor="#8b6b51" /><stop offset=".35" stopColor="#b88e65" /><stop offset=".7" stopColor="#725943" /><stop offset="1" stopColor="#443c30" /></linearGradient>
      </defs>
      <path className="haier-room-line" d="M40 420 H680 M68 420 V76 H650 V420 M252 76 V420 M270 260 H635" />
      <ellipse cx="376" cy="445" rx="300" ry="27" fill="#000" opacity=".23" />
      <ellipse className="haier-kitchen-aura" cx="454" cy="330" rx="225" ry="177" fill={`url(#${sceneId}-warm)`} />
      <g className="haier-fridge-body">
        <path d="M90 111 L230 103 L242 112 V419 L90 425 Z" fill="#1e2a25" stroke="#758679" strokeWidth="1" />
        <rect x="99" y="117" width="126" height="286" rx="5" fill={`url(#${sceneId}-interior)`} className="haier-fridge-light" />
        <g className="haier-fridge-contents">
          <path d="M105 186 H218 M105 257 H218 M105 330 H218" stroke="#fff0cf" strokeWidth="3" />
          <rect x="115" y="146" width="28" height="37" rx="5" fill="#7d9271" /><rect x="119" y="138" width="20" height="9" rx="2" fill="#d9e0be" />
          <rect x="155" y="155" width="44" height="27" rx="6" fill="#c69465" /><path d="M156 157 Q178 144 200 157" fill="#e6bd8e" />
          <ellipse cx="140" cy="240" rx="21" ry="13" fill="#c5794b" /><ellipse cx="181" cy="237" rx="18" ry="16" fill="#758758" />
          <path d="M120 285 L125 322 H161 L166 285 Z" fill="#e7d8b1" /><path d="M175 284 L180 322 H204 L209 284 Z" fill="#a8ad82" />
        </g>
        <g className="haier-fridge-door">
          <path d="M90 111 L231 106 V420 L90 425 Z" fill={`url(#${sceneId}-door)`} stroke="#89958a" strokeWidth="1" />
          <path d="M93 311 L228 308" stroke="#1e2c24" strokeWidth="3" />
          <path d="M216 206 V281 M216 332 V379" stroke="#adbaaa" strokeWidth="4" strokeLinecap="round" />
          <rect x="111" y="142" width="66" height="30" rx="3" fill="#16271e" />
          <circle cx="124" cy="157" r="3" fill="#c5d5a5" /><path d="M136 153 H162 M136 160 H153" stroke="#889d7b" strokeWidth="2" />
        </g>
        <g className="haier-fridge-sense"><circle cx="166" cy="244" r="23" /><circle cx="166" cy="244" r="35" /><path d="M158 244 h16 M166 236 v16" /></g>
      </g>
      <g className="haier-cabinet-body">
        <path d="M264 341 L639 329 L663 349 L279 363 Z" fill={`url(#${sceneId}-counter)`} stroke="#7c8c7e" />
        <path d="M279 363 L663 349 V425 L279 442 Z" fill="#27372d" stroke="#53634f" />
        <path d="M282 375 L659 360 M467 370 V432 M288 433 L655 417" stroke="#45583f" fill="none" />
        <path d="M345 382 L395 380 M525 375 L576 373" stroke="#a1aa87" strokeWidth="3" strokeLinecap="round" />
      </g>
      <g className="haier-cooktop-body">
        <path d="M314 326 L583 318 L613 343 L342 353 Z" fill="#111c17" stroke="#60705e" />
        <ellipse className="haier-burner-ring haier-burner-back" cx="522" cy="332" rx="30" ry="9" />
        <ellipse className="haier-burner-ring" cx="416" cy="329" rx="56" ry="17" />
        <ellipse className="haier-heat-ring" cx="416" cy="329" rx="48" ry="13" />
        <path className="haier-flame" d="M376 320 Q374 304 380 296 Q379 310 386 315 M395 324 Q389 301 398 289 Q396 307 404 318 M419 325 Q410 302 423 288 Q418 305 429 320 M442 321 Q438 302 448 295 Q444 309 451 316" />
        <path d="M367 278 Q414 266 466 278 L458 316 Q418 336 375 318 Z" fill={`url(#${sceneId}-pot)`} stroke="#c99b71" />
        <ellipse cx="416" cy="278" rx="50" ry="15" fill="#5c503c" stroke="#caa47d" strokeWidth="2" />
        <ellipse cx="416" cy="279" rx="42" ry="10" fill="#be7b46" />
        <path d="M390 278 Q399 273 406 278 M421 278 Q430 272 438 279" fill="none" stroke="#eac08a" strokeWidth="2" className="haier-food-simmer" />
        <path d="M368 287 L345 286 Q335 294 346 300 L372 302 M466 285 L486 283 Q496 291 487 297 L464 300" fill="none" stroke="#9e7a55" strokeWidth="5" />
        <circle cx="560" cy="339" r="5" fill="#ab9b7a" /><circle cx="580" cy="338" r="5" fill="#ab9b7a" />
      </g>
      <g className="haier-steam" fill="none" stroke="#e1c7a8" strokeWidth="2" strokeLinecap="round">
        <path d="M392 260 C369 231 414 216 391 188" /><path d="M420 256 C400 224 443 215 420 175" /><path d="M448 260 C429 236 466 215 445 192" />
      </g>
      <g className="haier-hood-body">
        <path d="M392 78 H486 V144 H392 Z" fill={`url(#${sceneId}-metal)`} stroke="#6a7b70" />
        <path d="M365 144 H514 L556 177 H324 Z" fill={`url(#${sceneId}-metal)`} stroke="#7d8b7b" />
        <path d="M324 177 H556 V188 H324 Z" fill="#26362d" stroke="#84927b" />
        <path d="M348 182 H408 M467 182 H530" stroke="#ecc296" strokeWidth="3" className="haier-hood-light" />
        <circle cx="436" cy="181" r="2" fill="#d6e6bb" /><circle cx="446" cy="181" r="2" fill="#899a80" />
      </g>
      <g className="haier-airflow" fill="none" stroke="#d5d7a7" strokeWidth="1.5">
        <path d="M361 278 C343 246 350 217 375 193" /><path d="M477 276 C501 247 498 218 474 193" /><path d="M406 250 C393 227 401 209 415 194" /><path d="M442 250 C454 224 447 207 440 194" />
      </g>
      <g className="haier-shelf"><path d="M552 239 H642 L651 246 H558 Z" fill="#617258" /><path d="M575 236 V207 Q585 195 594 207 V236" fill="#a4a78d" /><path d="M609 237 V216 H629 V237" fill="#9c7558" /><path d="M619 217 Q601 195 611 185 Q628 195 619 217 M619 214 Q632 188 639 195 Q642 205 619 214" fill="#718563" /></g>
      <g className="haier-room-annotation"><path d="M95 454 H245 M265 454 H655" /><text x="95" y="474">EMBODIED INTERACTION</text><text x="655" y="474" textAnchor="end">KITCHEN / CONCEPT</text></g>
    </svg>
    <div className={`haier-scene-caption haier-caption-${appliance}`}><span /><b>{appliance === "fridge" ? (en ? "A memory, within reach." : "一段记忆，触手可及。") : appliance === "cooktop" ? (en ? "Your hands. Your flavor." : "亲手参与，才有自己的味道。") : (en ? "An atmosphere that responds." : "让空气，也成为反馈。")}</b></div>
  </div>;
}

export default function HaierExperience({ en }: { en: boolean }) {
  const { host, running, paused, reduced, togglePaused } = useShowcaseMotion<HTMLDivElement>();
  const [appliance, setAppliance] = useState<Appliance>("cooktop");
  const [open, setOpen] = useState(false);
  const [heat, setHeat] = useState(65);
  const [airflow, setAirflow] = useState(55);
  const sceneId = `haier-${useId().replace(/:/g, "")}`;
  const story = stories[appliance];
  const intensity = appliance === "hood" ? airflow : heat;
  const valueLabel = intensity < 34 ? (en ? "Gentle" : "轻柔") : intensity < 67 ? (en ? "Balanced" : "适中") : (en ? "Intense" : "充沛");

  const selectAppliance = (next: Appliance) => { setAppliance(next); if (next !== "fridge") setOpen(false); };

  return <div ref={host} className="haier-experience" data-running={running} data-selected={appliance}>
    <div className="haier-experience-top"><span className="haier-experience-wordmark">Haier<span>×</span>BEYOND THE SCREEN</span><span>{en ? "INTERACTION CONCEPT" : "概念交互演示"}</span></div>
    <div className="haier-experience-heading"><h4>{en ? <>Less screen.<br /><em>More feeling.</em></> : <>超越屏幕，<br /><em>回到生活的感知。</em></>}</h4><p>{en ? "A kitchen that remembers, senses, and invites you to take part." : "会记忆、能感知，也邀请你参与的厨房。"}</p></div>
    <div className="haier-experience-main">
      <div className="haier-story">
        <span className="haier-story-kicker"><Sparkles size={14} />{story.label}</span>
        <div className="haier-story-copy" aria-live="polite"><h5>{en ? story.titleEn : story.titleZh}</h5><p>{en ? story.bodyEn : story.bodyZh}</p></div>
        <div className="haier-physical-control">
          {appliance === "fridge" ? <>
            <button className="haier-door-button" type="button" aria-pressed={open} onClick={() => setOpen(value => !value)}><Refrigerator size={20} /><span>{open ? (en ? "Close the door" : "合上冰箱") : (en ? "Open a memory" : "打开风味记忆")}</span><i className={open ? "is-open" : ""} /></button>
            <div className="haier-flavor-memory" data-open={open}><span>{en ? "A TASTE OF HOME" : "家的味道"}</span><strong>{open ? (en ? "Sunday tomato stew" : "周末的番茄炖煮") : (en ? "A memory is waiting" : "等待被唤起的记忆")}</strong><p>{open ? (en ? "Warm · familiar · made together" : "温暖 · 熟悉 · 一起完成") : (en ? "Stored in ingredients, recalled by touch." : "藏在食材里，轻触即想起。")}</p></div>
          </> : <>
            <div className="haier-dial-row"><div className="haier-dial" aria-hidden="true" style={{ "--haier-dial-angle": `${-130 + intensity * 2.6}deg` } as CSSProperties}><div><i /></div></div><div className="haier-dial-reading"><span>{appliance === "cooktop" ? (en ? "HEAT INTENSITY" : "火候感知") : (en ? "AIRFLOW INTENSITY" : "风量感知")}</span><strong>{valueLabel}</strong><small>{en ? "Turn it. Feel the response." : "转动之间，感知回应。"}</small></div></div>
            <label className="haier-slider-label" htmlFor={`${sceneId}-intensity`}>{appliance === "cooktop" ? (en ? "Adjust the heat" : "调节火候") : (en ? "Adjust the airflow" : "调节风量")}<span>{intensity}%</span></label>
            <input id={`${sceneId}-intensity`} className="haier-range" type="range" min="0" max="100" value={intensity} aria-valuetext={`${intensity}%, ${valueLabel}`} onChange={event => appliance === "cooktop" ? setHeat(Number(event.target.value)) : setAirflow(Number(event.target.value))} style={{ "--haier-range-fill": `${intensity}%` } as CSSProperties} />
          </>}
        </div>
        <p className="haier-interaction-hint"><Hand size={15} />{en ? story.hintEn : story.hintZh}</p>
      </div>
      <KitchenScene appliance={appliance} open={open} heat={heat} airflow={airflow} en={en} sceneId={sceneId} />
    </div>
    <div className="haier-appliance-tabs" role="group" aria-label={en ? "Explore an appliance" : "选择家电体验"}>{appliances.map(item => <button type="button" key={item.id} aria-pressed={appliance === item.id} onClick={() => selectAppliance(item.id)}><item.icon size={21} /><span><strong>{en ? item.en : item.zh}</strong><small>{en ? item.actionEn : item.actionZh}</small></span><i /></button>)}</div>
    <div className="haier-experience-footer"><p>{en ? "A concept for embodied interaction · Appliance behavior is illustrative." : "具身交互概念 · 家电行为为设计示意。"}</p><button type="button" className="haier-motion-button" disabled={!!reduced} aria-pressed={paused || !!reduced} onClick={togglePaused}>{paused || reduced ? <Play size={13} /> : <Pause size={13} />}{reduced ? (en ? "Reduced motion" : "已减少动态效果") : paused ? (en ? "Resume motion" : "继续动态") : (en ? "Pause motion" : "暂停动态")}</button></div>
  </div>;
}
