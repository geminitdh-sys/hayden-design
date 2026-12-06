import { useEffect, useId, useRef, type CSSProperties } from "react";
import { useShowcaseMotion } from "../hooks/useShowcaseMotion";
import { assetUrl } from "../lib/assetUrl";
import type { ShowcaseProject } from "../types/project";
import "./project-artwork.css";

type Props = { project: ShowcaseProject; en: boolean; active?: boolean };

const accents: Record<string, string> = {
  "conning-display": "#d2e8a3", haier: "#dfb080", pawmind: "#d0b6ca",
  "ctc-device": "#97cbd3", "motion-light-study": "#c2cae9",
  "motion-type-study": "#d2e8a3", "motion-signal-study": "#dcb29c",
  "ai-research-copilot": "#abcdb5", "ai-interface-lab": "#afbedc",
};

/** Live covers are decorative; the enclosing archive card supplies its title and action. */
export default function ProjectArtwork({ project, en, active = true }: Props) {
  const { host, running } = useShowcaseMotion<HTMLDivElement>();
  const video = useRef<HTMLVideoElement>(null);
  const id = useId().replace(/:/g, "");
  const animate = running && active;
  const media = project.previewMedia;
  const isVideo = !!media && /\.(mp4|webm|ogg)(?:[?#]|$)/i.test(media);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    if (animate) void element.play().catch(() => { /* A paused first frame remains usable. */ });
    else element.pause();
    return () => element.pause();
  }, [animate, media]);

  return (
    <div ref={host} className="project-artwork" data-running={animate} data-artwork={project.slug}
      style={{ "--art-accent": accents[project.slug] ?? "#d2e8a3" } as CSSProperties} aria-hidden="true">
      {media ? isVideo
        ? <video ref={video} src={assetUrl(media)} muted loop playsInline preload="metadata" tabIndex={-1} />
        : <img src={assetUrl(media)} alt="" loading="lazy" decoding="async" />
        : <svg className="project-artwork-svg" viewBox="0 0 360 250" fill="none">
          <defs>
            <pattern id={`${id}-grid`} width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" stroke="currentColor" strokeOpacity=".075" strokeWidth=".65" /></pattern>
            <radialGradient id={`${id}-glow`}><stop stopColor="currentColor" stopOpacity=".13" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></radialGradient>
            <linearGradient id={`${id}-scan`} x1="0" x2="0" y1="0" y2="1"><stop stopColor="currentColor" stopOpacity="0" /><stop offset="1" stopColor="currentColor" stopOpacity=".12" /></linearGradient>
          </defs>
          <rect width="360" height="250" fill={`url(#${id}-grid)`} />
          <ellipse cx="180" cy="130" rx="172" ry="112" fill={`url(#${id}-glow)`} />
          <g className="art-corner-marks" stroke="currentColor" strokeOpacity=".35" strokeWidth=".8"><path d="M20 33V20H33M327 20H340V33M20 217V230H33M327 230H340V217" /></g>
          {project.slug === "conning-display" ? <Maritime />
            : project.slug === "haier" ? <Thermal />
              : project.slug === "pawmind" ? <Companion />
                : project.slug === "ctc-device" ? <Cellular scanId={`${id}-scan`} />
                  : project.slug === "motion-light-study" ? <LightStudy />
                    : project.slug === "motion-type-study" ? <TypeStudy />
                      : project.slug === "motion-signal-study" ? <SignalStudy />
                        : project.slug === "ai-research-copilot" ? <ResearchGraph />
                          : <AdaptiveInterface />}
          <text x="29" y="221" className="art-micro-text">{project.hasDetailPage ? (en ? "INTERACTION STUDY" : "交互设计研究") : (en ? "CONCEPT PREVIEW" : "概念占位预览")}</text>
          <text x="331" y="221" textAnchor="end" className="art-micro-text">{project.number} / {project.categories[0]?.toUpperCase()}</text>
        </svg>}
      <span className="art-surface-shine" />
    </div>
  );
}

function Maritime() {
  return <>
    <g stroke="currentColor" strokeWidth=".8">
      {[26, 49, 73].map(r => <circle key={r} cx="180" cy="117" r={r} opacity={r === 73 ? ".5" : ".23"} />)}
      <path d="M180 36V198M99 117H261" opacity=".2" strokeDasharray="3 5" />
      <path d="M103 84H70V61H40M257 147H290V175H322" opacity=".35" />
      <g className="art-radar-sweep"><path d="M180 117V44" strokeWidth="1.3" opacity=".8" /><path d="M180 117L142 55A73 73 0 0 1 180 44Z" fill="currentColor" fillOpacity=".07" stroke="none" /></g>
      <path d="M145 150L162 128L185 121L207 87L229 91" strokeDasharray="3 4" opacity=".8" />
      <circle className="art-pulse" cx="207" cy="87" r="7" opacity=".7" /><circle cx="207" cy="87" r="2" fill="currentColor" />
      <path d="M180 108L185 122L180 119L175 122Z" fill="currentColor" fillOpacity=".75" />
      <rect x="34" y="88" width="38" height="55" rx="3" opacity=".2" /><path d="M42 132V121M50 132V107M58 132V115M66 132V98" opacity=".6" />
      <rect x="287" y="61" width="39" height="65" rx="3" opacity=".2" /><path d="M294 74H318M294 82H309M294 104H318M294 112H313" opacity=".4" />
    </g>
    <text x="180" y="35" textAnchor="middle" className="art-instrument-label">N</text>
  </>;
}

function Thermal() {
  return <>
    <g transform="translate(180 115)">
      <g className="art-thermal-orbit" stroke="currentColor" strokeWidth=".8">
        {[0, 1, 2, 3, 4, 5].map(i => <ellipse key={i} rx={32 + i * 10} ry={23 + i * 8} transform={`rotate(${i * 16})`} opacity={.72 - i * .09} />)}
      </g>
      <circle r="18" fill="currentColor" fillOpacity=".06" stroke="currentColor" strokeOpacity=".5" />
      <path d="M-8 7C-16-3 3-5-1-17C16-3 13 10 0 13" stroke="currentColor" opacity=".8" />
    </g>
    <g stroke="currentColor" strokeWidth=".8" opacity=".3"><path d="M63 80V55H118M242 55H297V80M63 151V178H118M242 178H297V151" /><path d="M73 193H288" /><circle cx="157" cy="193" r="2" fill="currentColor" /><circle cx="180" cy="193" r="2" /><circle cx="203" cy="193" r="2" /></g>
    <g className="art-steam" stroke="currentColor" strokeOpacity=".45"><path d="M88 126C76 113 99 104 87 91M272 126C260 113 283 104 271 91" /></g>
  </>;
}

function Companion() {
  return <>
    <rect x="128" y="35" width="104" height="164" rx="17" stroke="currentColor" strokeOpacity=".32" />
    <path d="M164 43H196" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" strokeLinecap="round" />
    <circle cx="180" cy="107" r="39" stroke="currentColor" strokeOpacity=".17" strokeDasharray="2 4" />
    <path d="M153 103L151 78L168 86Q180 81 192 86L209 78L207 103Q215 128 180 135Q145 128 153 103Z" stroke="currentColor" strokeOpacity=".8" fill="currentColor" fillOpacity=".045" />
    <g className="art-pet-eyes" fill="currentColor"><ellipse cx="168" cy="106" rx="2.5" ry="3.5" /><ellipse cx="192" cy="106" rx="2.5" ry="3.5" /></g>
    <path d="M177 117L180 119L183 117M180 119V122M174 123Q177 127 180 122Q183 127 186 123" stroke="currentColor" strokeLinecap="round" />
    <path className="art-wave-trace" d="M142 159H149L153 152L158 169L165 146L171 165L177 155L182 160H190L194 151L200 169L205 156L210 160H218" stroke="currentColor" strokeWidth="1.2" />
    <rect x="146" y="181" width="68" height="3" rx="1.5" fill="currentColor" fillOpacity=".14" />
    <g stroke="currentColor" strokeOpacity=".25" strokeDasharray="3 4"><path d="M128 94H90V68H58M232 134H272V161H306" /></g>
    <circle className="art-pulse" cx="90" cy="94" r="5" stroke="currentColor" strokeOpacity=".7" /><circle cx="272" cy="134" r="3" fill="currentColor" fillOpacity=".4" />
  </>;
}

function Cellular({ scanId }: { scanId: string }) {
  const cells = [[93, 84, 13], [134, 115, 10], [181, 80, 15], [225, 108, 9], [267, 72, 12], [80, 156, 9], [169, 158, 12], [230, 169, 15], [280, 144, 9]];
  return <>
    <rect x="49" y="42" width="262" height="151" rx="8" stroke="currentColor" strokeOpacity=".28" />
    <path d="M65 64H295M65 178H295M63 55V181M297 55V181" stroke="currentColor" strokeOpacity=".12" strokeDasharray="2 4" />
    {cells.map(([cx, cy, r], i) => <g key={i} className="art-cell" style={{ "--i": i } as CSSProperties}><circle cx={cx} cy={cy} r={r} stroke="currentColor" strokeOpacity={i === 2 ? ".9" : ".4"} fill="currentColor" fillOpacity={i === 2 ? ".12" : ".035"} /><circle cx={cx - 2} cy={cy + 1} r={r * .37} fill="currentColor" fillOpacity=".3" /></g>)}
    <g className="art-cell-scan"><rect x="64" y="45" width="232" height="28" fill={`url(#${scanId})`} /><path d="M64 73H296" stroke="currentColor" strokeOpacity=".55" /></g>
    <path d="M159 58H151V66M203 58H211V66M151 96V104H159M211 96V104H203" stroke="currentColor" strokeOpacity=".55" />
  </>;
}

function LightStudy() {
  return <>
    <g className="art-light-orbit" stroke="currentColor" strokeWidth=".8">
      {Array.from({ length: 13 }, (_, i) => <ellipse key={i} cx="180" cy="119" rx={14 + i * 5.7} ry="76" transform={`rotate(${i * 7} 180 119)`} opacity={.15 + i * .045} />)}
    </g>
    <path d="M66 190H294" stroke="currentColor" strokeOpacity=".13" />
    <circle cx="180" cy="119" r="3" fill="currentColor" />
    <path d="M45 115H75M285 115H315" stroke="currentColor" strokeOpacity=".4" />
  </>;
}

function TypeStudy() {
  return <>
    <g stroke="currentColor" strokeOpacity=".2"><path d="M48 58H312M48 179H312M72 44V193M288 44V193" strokeDasharray="3 4" /></g>
    <g className="art-type-shift" stroke="currentColor" strokeWidth="1.2">
      <path d="M81 164V74H107L129 126L152 74H178V164H155V114L137 153H121L103 114V164Z" fill="currentColor" fillOpacity=".055" />
      <path d="M199 74H282V96H252V164H229V96H199Z" fill="currentColor" fillOpacity=".17" />
    </g>
    <g className="art-type-echo" stroke="currentColor" strokeWidth=".6" opacity=".23"><path d="M81 164V74H107L129 126L152 74H178V164H155V114L137 153H121L103 114V164ZM199 74H282V96H252V164H229V96H199Z" /></g>
    <circle cx="72" cy="58" r="2" fill="currentColor" /><circle cx="288" cy="179" r="2" fill="currentColor" />
  </>;
}

function SignalStudy() {
  return <>
    <g stroke="currentColor" strokeOpacity=".18"><path d="M43 120H317M180 45V195" strokeDasharray="3 5" /><ellipse cx="180" cy="120" rx="129" ry="59" /></g>
    <g className="art-signal-bars" fill="currentColor">
      {Array.from({ length: 33 }, (_, i) => {
        const h = 15 + Math.pow(Math.sin(i * .58), 2) * (96 - Math.abs(i - 16) * 3);
        return <rect key={i} x={52 + i * 8} y={120 - h / 2} width="2.5" height={h} rx="1.25" opacity={.3 + .6 * (1 - Math.abs(i - 16) / 20)} style={{ "--i": i } as CSSProperties} />;
      })}
    </g>
    <circle cx="43" cy="120" r="3" fill="currentColor" /><circle cx="317" cy="120" r="3" fill="currentColor" />
    <path d="M64 194H112M248 194H296" stroke="currentColor" strokeOpacity=".3" />
  </>;
}

function ResearchGraph() {
  const points = [[72, 71], [71, 161], [180, 117], [276, 64], [291, 126], [258, 180]];
  return <>
    <g stroke="currentColor" strokeWidth=".8"><path className="art-network-flow" d="M72 71L180 117L71 161M180 117L276 64M180 117L291 126M180 117L258 180" opacity=".5" strokeDasharray="3 5" /><path d="M72 71L71 161M276 64L291 126L258 180" opacity=".13" /></g>
    <circle className="art-pulse" cx="180" cy="117" r="31" stroke="currentColor" strokeOpacity=".3" />
    {points.map(([x, y], i) => <g key={i}><rect x={x - (i === 2 ? 21 : 16)} y={y - (i === 2 ? 21 : 16)} width={i === 2 ? 42 : 32} height={i === 2 ? 42 : 32} rx={i === 2 ? 13 : 7} fill="#0b0d0f" stroke="currentColor" strokeOpacity={i === 2 ? ".8" : ".35"} /><path d={`M${x - 7} ${y - 4}H${x + 7}M${x - 7} ${y + 3}H${x + 3}`} stroke="currentColor" strokeOpacity=".6" /></g>)}
  </>;
}

function AdaptiveInterface() {
  return <>
    <g stroke="currentColor" strokeWidth=".8"><rect x="54" y="46" width="252" height="148" rx="8" opacity=".3" /><path d="M54 68H306M112 68V194" opacity=".2" /></g>
    <g fill="currentColor" opacity=".32"><circle cx="66" cy="57" r="1.5" /><circle cx="73" cy="57" r="1.5" /><circle cx="80" cy="57" r="1.5" /><rect x="67" y="84" width="31" height="3" rx="1" /><rect x="67" y="100" width="23" height="3" rx="1" /><rect x="67" y="116" width="28" height="3" rx="1" /></g>
    <g className="art-adaptive-panels" stroke="currentColor" strokeWidth=".8">
      <rect className="art-adaptive-main" x="125" y="82" width="105" height="65" rx="4" fill="currentColor" fillOpacity=".06" strokeOpacity=".65" />
      <rect x="241" y="82" width="51" height="65" rx="4" strokeOpacity=".22" />
      <rect x="125" y="159" width="167" height="22" rx="4" strokeOpacity=".22" />
      <path d="M138 134L150 117L167 122L180 102L196 109L216 95" strokeOpacity=".7" />
      <path d="M251 96H281M251 105H274M251 114H278M251 123H267M138 170H194" strokeOpacity=".3" />
    </g>
    <circle className="art-pulse" cx="180" cy="102" r="5" stroke="currentColor" strokeOpacity=".7" />
  </>;
}
