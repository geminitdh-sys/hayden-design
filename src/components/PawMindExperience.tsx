import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Heart, Leaf, PawPrint, Pause, Play, ScanLine, Sparkles, Volume2 } from "lucide-react";
import { useShowcaseMotion } from "../hooks/useShowcaseMotion";
import "./pawmind-experience.css";

type Mood = "relaxed" | "curious" | "space";

const moods = {
  relaxed: {
    name: ["放松", "Relaxed"], title: ["这一刻，安心就很好。", "A little moment of calm."],
    emotion: ["它可能很放松", "Possibly feeling relaxed"],
    clue: ["姿态松弛，耳朵自然垂落", "A loose posture and softly resting ears"],
    suggestion: ["在它身边，安静地陪一会儿。", "Stay close and share a quiet moment."],
    note: ["陪伴，不一定需要做什么。", "Sometimes, being there is enough."],
    signal: [35, 24, 42], color: "#b7c6a2",
  },
  curious: {
    name: ["好奇", "Curious"], title: ["世界，又多了一点新鲜。", "Something caught their eye."],
    emotion: ["它可能有些好奇", "Possibly feeling curious"],
    clue: ["头部微倾，耳朵朝向声音", "A tilted head, ears turned toward a sound"],
    suggestion: ["拿起熟悉的玩具，邀请它探索。", "Offer a familiar toy and explore together."],
    note: ["跟着它的节奏，发现小小惊喜。", "Follow their lead. Find a little wonder."],
    signal: [72, 51, 81], color: "#e3b36e",
  },
  space: {
    name: ["想独处", "Needs space"], title: ["留一点空间，也是一种爱。", "A little space can be love."],
    emotion: ["它可能需要一点空间", "Possibly needing some space"],
    clue: ["身体稍向后，注意力转向别处", "Leaning back and looking away"],
    suggestion: ["放轻声音，让它自己决定靠近。", "Keep things quiet. Let them approach you."],
    note: ["理解它的边界，让信任慢慢靠近。", "Respect their space. Let trust come gently."],
    signal: [48, 18, 28], color: "#b9acd2",
  },
} as const;

function Puppy({ mood }: { mood: Mood }) {
  return <svg className="pawmind-puppy" viewBox="0 0 320 275" aria-hidden="true">
    <ellipse cx="164" cy="247" rx="89" ry="11" fill="#785e4d" opacity=".08" />
    <g className="pawmind-puppy-body">
      <path className="pawmind-tail" d="M218 209 C253 203 266 177 248 169 C237 165 238 186 219 185" fill="#d99e66" />
      <path d="M119 166 C99 184 104 226 116 238 Q160 254 208 237 C219 213 218 180 198 166 Z" fill="#e9bb85" />
      <ellipse cx="164" cy="211" rx="34" ry="37" fill="#f9dfb8" />
      <path d="M119 210 Q107 225 110 242 Q123 252 144 243 L144 219 M187 219 L187 243 Q207 252 218 242 Q223 228 209 211" fill="#e7b77f" />
      <path d="M123 240 V245 M133 241 V247 M196 241 V247 M205 239 V245" fill="none" stroke="#c98d5c" strokeWidth="2" strokeLinecap="round" />
      <g className="pawmind-puppy-head">
        <path className="pawmind-ear pawmind-ear-left" d="M115 65 C88 52 65 81 69 117 C73 145 92 153 109 126 L128 85 Z" fill="#c78d60" />
        <path className="pawmind-ear pawmind-ear-right" d="M205 65 C232 52 255 81 251 117 C247 145 228 153 211 126 L192 85 Z" fill="#c78d60" />
        <path d="M97 108 C96 67 119 43 160 43 C203 43 224 69 223 108 L220 142 C216 174 190 185 160 185 C127 185 101 172 98 142 Z" fill="#f0c891" />
        <path d="M146 47 Q160 61 173 47 L181 99 Q160 119 139 99 Z" fill="#f8ddb4" />
        <ellipse className="pawmind-cheek" cx="119" cy="135" rx="16" ry="9" fill="#e6a18a" opacity=".35" />
        <ellipse className="pawmind-cheek" cx="201" cy="135" rx="16" ry="9" fill="#e6a18a" opacity=".35" />
        <g className="pawmind-eye pawmind-eye-left"><ellipse cx="129" cy="111" rx="6.5" ry="8" fill="#544039" /><circle cx="131" cy="108" r="2" fill="#fff7eb" /></g>
        <g className="pawmind-eye pawmind-eye-right"><ellipse cx="191" cy="111" rx="6.5" ry="8" fill="#544039" /><circle cx="193" cy="108" r="2" fill="#fff7eb" /></g>
        {mood === "curious" && <path d="M120 92 Q128 88 136 92 M184 89 Q192 85 200 90" fill="none" stroke="#a36d46" strokeWidth="2.5" strokeLinecap="round" />}
        <ellipse cx="146" cy="145" rx="23" ry="21" fill="#fae5c5" />
        <ellipse cx="174" cy="145" rx="23" ry="21" fill="#fae5c5" />
        <path d="M150 131 Q160 126 170 131 Q170 140 160 144 Q150 140 150 131" fill="#66483d" />
        <path d={mood === "space" ? "M160 145 V151 M148 155 Q160 150 172 155" : "M160 145 V151 Q150 160 143 153 M160 151 Q170 160 177 153"} fill="none" stroke="#8d5c47" strokeWidth="2.5" strokeLinecap="round" />
        {mood === "curious" && <path d="M154 157 Q160 161 166 157 L165 170 Q160 176 155 170 Z" fill="#d68d86" />}
        <path d="M121 175 Q160 189 201 175 L198 184 Q160 199 124 184 Z" fill="#9c8aa5" />
        <circle cx="161" cy="192" r="8" fill="#efd7a0" stroke="#d5ba82" />
        <path d="M158 191 L161 194 L165 189" fill="none" stroke="#a88a5c" strokeWidth="1.5" strokeLinecap="round" />
      </g>
    </g>
    {mood === "relaxed" && <g className="pawmind-pet-symbol"><path d="M249 84 C235 72 236 58 246 57 C252 57 256 61 257 65 C265 51 280 57 277 68 C274 78 262 84 257 88 Z" fill="#b7c6a2" /><circle cx="68" cy="172" r="4" fill="#cbd4bc" /></g>}
    {mood === "curious" && <g className="pawmind-pet-symbol" fill="#d8ab6d"><path d="M264 56 L268 68 L280 72 L268 76 L264 88 L260 76 L248 72 L260 68 Z" /><path d="M68 154 L71 162 L79 165 L71 168 L68 176 L65 168 L57 165 L65 162 Z" /></g>}
    {mood === "space" && <g className="pawmind-pet-symbol" fill="none" stroke="#b5a3c9" strokeWidth="3" strokeLinecap="round"><path d="M249 74 Q261 68 269 76 M250 85 Q261 79 268 87" /><path d="M57 167 Q65 161 73 167" /></g>}
  </svg>;
}

export default function PawMindExperience({ en }: { en: boolean }) {
  const { host, running, paused, reduced, togglePaused } = useShowcaseMotion<HTMLDivElement>();
  const [mood, setMood] = useState<Mood>("relaxed");
  const [scanning, setScanning] = useState(false);
  const [observed, setObserved] = useState(false);
  const remaining = useRef(2200);
  const index = en ? 1 : 0;
  const current = moods[mood];

  useEffect(() => {
    if (!scanning) return;
    if (reduced) { setScanning(false); setObserved(true); return; }
    if (!running) return;
    const started = performance.now();
    const timer = window.setTimeout(() => { setScanning(false); setObserved(true); }, remaining.current);
    return () => { window.clearTimeout(timer); remaining.current = Math.max(0, remaining.current - (performance.now() - started)); };
  }, [scanning, running, reduced]);

  function observe() {
    remaining.current = 2200;
    setObserved(false);
    if (reduced || paused) { setObserved(true); return; }
    setScanning(true);
  }

  function selectMood(next: Mood) {
    setScanning(false);
    setObserved(false);
    setMood(next);
  }

  return <div ref={host} className="pawmind-experience" data-mood={mood} data-running={running} data-scanning={scanning} style={{ "--pawmind-mood": current.color } as CSSProperties} role="region" aria-label={en ? "PawMind interactive companion concept" : "爪语通陪伴体验交互演示"}>
    <header className="pawmind-topline"><span className="pawmind-wordmark"><PawPrint size={23} />PawMind<span>爪语通</span></span><span className="pawmind-edition">{en ? "A LITTLE CLOSER, EVERY DAY" : "让每一次陪伴，多一点理解"}</span></header>
    <div className="pawmind-main">
      <div className="pawmind-story">
        <span className="pawmind-kicker"><Heart size={14} />{en ? "UNDERSTANDING, WITH WARMTH" : "有温度的 AI 陪伴体验"}</span>
        <h4>{en ? <>Little signals.<br /><em>Closer hearts.</em></> : <>看懂它<br /><em>没说的情绪。</em></>}</h4>
        <p className="pawmind-intro">{en ? "A tilt of the head. A softer breath. Small moments can open a conversation." : "一个歪头，一次呼吸，一点靠近。\n让那些细小的信号，成为彼此理解的开始。"}</p>
        <div className="pawmind-mood-options" role="group" aria-label={en ? "Choose an illustrative pet state" : "选择示意宠物状态"}>
          {(Object.keys(moods) as Mood[]).map(value => <button type="button" key={value} aria-pressed={mood === value} onClick={() => selectMood(value)}>{value === "relaxed" ? <Leaf size={15} /> : value === "curious" ? <Sparkles size={15} /> : <Heart size={15} />}{moods[value].name[index]}</button>)}
        </div>
        <div className="pawmind-story-note"><span />{current.title[index]}</div>
        <button type="button" className="pawmind-observe" disabled={scanning} onClick={observe}><ScanLine size={18} />{scanning ? (en ? "Observing this moment…" : "正在观察这一刻…") : observed ? (en ? "Observe again" : "再观察一次") : (en ? "Observe this moment" : "观察这一刻")}</button>
        <p className="pawmind-demo-note">{en ? "Try a state, then observe. This is an interactive concept; no camera or microphone is used." : "切换状态，体验一次观察。\n概念交互演示，不调用摄像头或麦克风。"}</p>
      </div>

      <div className="pawmind-scene">
        <div className="pawmind-orbit pawmind-orbit-one" aria-hidden="true" /><div className="pawmind-orbit pawmind-orbit-two" aria-hidden="true" />
        <div className="pawmind-floating-note pawmind-note-heart" aria-hidden="true"><Heart size={18} /><span>{en ? "A little closer" : "靠近一点点"}</span></div>
        <div className="pawmind-phone">
          <div className="pawmind-phone-top" aria-hidden="true"><span>9:41</span><i /><span className="pawmind-phone-signal">••• ▰</span></div>
          <div className="pawmind-app-header"><div><span>{en ? "HELLO, LITTLE FRIEND" : "今天，也想多懂你一点"}</span><strong>{en ? "Momo’s moment" : "毛毛的这一刻"}</strong></div><span className="pawmind-avatar"><PawPrint size={20} /></span></div>
          <div className="pawmind-pet-stage">
            <span className="pawmind-pet-state"><i />{scanning ? (en ? "Observing" : "观察中") : current.name[index]}</span>
            <Puppy mood={mood} />
            <div className="pawmind-scan-corners" aria-hidden="true"><i /><i /><i /><i /></div>
            {scanning && <div className="pawmind-scan-line" aria-hidden="true" />}
            <span className="pawmind-pet-name">MOMO<span>{en ? "A GOOD LITTLE SOUL" : "今天也是好孩子"}</span></span>
          </div>
          <div className="pawmind-emotion-card" aria-live="polite" aria-atomic="true"><span className="pawmind-emotion-icon">{scanning ? <ScanLine size={19} /> : <Heart size={19} />}</span><div><span>{scanning ? (en ? "CONNECTING THE LITTLE SIGNALS" : "正在连接细小的信号") : observed ? (en ? "ILLUSTRATIVE OBSERVATION COMPLETE" : "示意观察完成") : (en ? "A POSSIBLE FEELING" : "一种可能的心情")}</span><strong>{scanning ? (en ? "Looking a little closer…" : "再仔细看一看…") : current.emotion[index]}</strong></div></div>
          <div className="pawmind-cues"><span><EyeIcon />{en ? "Posture" : "姿态"}</span><span><Volume2 size={12} />{en ? "Sound" : "声音"}</span><span><ActivityIcon />{en ? "Behavior" : "行为"}</span>{current.signal.map((value, i) => <div key={i}><i style={{ width: `${value}%` }} /></div>)}</div>
          <div className="pawmind-care-card"><span><Sparkles size={13} />{en ? "A gentle response" : "试试这样回应它"}</span><p>{current.suggestion[index]}</p></div>
          <div className="pawmind-app-nav" aria-hidden="true"><span className="is-current"><PawPrint size={17} />{en ? "Moment" : "此刻"}</span><span><Heart size={17} />{en ? "Together" : "陪伴"}</span><span><Leaf size={17} />{en ? "Memories" : "记录"}</span></div>
        </div>
        <div className="pawmind-floating-note pawmind-note-insight"><span className="pawmind-insight-icon"><Sparkles size={16} /></span><div><strong>{en ? "Start with a small signal" : "从一个小信号开始"}</strong><p>{current.clue[index]}</p></div></div>
      </div>
    </div>
    <footer className="pawmind-bottomline"><div className="pawmind-journey"><span>{en ? "Observe" : "看见信号"}</span><i /><span>{en ? "Understand" : "理解心情"}</span><i /><span>{en ? "Respond" : "温柔回应"}</span></div><button type="button" className="pawmind-pause" onClick={togglePaused} disabled={!!reduced} aria-pressed={paused || !!reduced}>{paused || reduced ? <Play size={13} /> : <Pause size={13} />}{reduced ? (en ? "Reduced motion" : "已减少动态效果") : paused ? (en ? "Resume" : "继续动画") : (en ? "Pause" : "暂停动画")}</button></footer>
    <p className="pawmind-footnote">{en ? "Illustrative emotions and signals · Suggestions support everyday companionship, not a diagnosis." : "情绪与信号均为交互示意 · 理解可能的心情，为日常陪伴提供参考。"}</p>
  </div>;
}

function EyeIcon() {
  return <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M1 8s2.5-4 7-4 7 4 7 4-2.5 4-7 4-7-4-7-4Z" stroke="currentColor" /><circle cx="8" cy="8" r="2" stroke="currentColor" /></svg>;
}

function ActivityIcon() {
  return <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M1 8h3l2-5 4 10 2-5h3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
