import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import { useLanguage } from "../context/LanguageContext";

const studies = [
  { key: "fixation", name: "Fixation", zh: "注视", metric: "RFT / AFC", en: "Where attention stays", title: "注意力停留在哪里", textEn: "Read fixation duration and frequency to understand how information is weighted.", textZh: "通过注视时长与次数，理解信息被关注的程度。" },
  { key: "saccade", name: "Scanpath", zh: "扫视路径", metric: "TTFF / SEQUENCE", en: "How information is found", title: "信息如何被找到", textEn: "Trace visual search across a task to locate hesitation and unnecessary detours.", textZh: "沿任务追踪视觉搜索过程，发现迟疑与多余的跳转。" },
  { key: "aoi", name: "Areas of interest", zh: "兴趣区", metric: "AOI / TASK", en: "What the task demands", title: "任务真正需要什么", textEn: "Connect areas of interest with task priorities, then translate findings into interface decisions.", textZh: "将兴趣区与任务优先级对应，把研究结果转化为界面决策。" },
];

export default function ResearchSection() {
  const { language } = useLanguage();
  const en = language === "en";
  const reduced = useReducedMotion();
  return (
    <section id="research" className="research-section">
      <div className="research-ticker mono-label"><span>PERCEPTION</span><span aria-hidden="true">+</span><span>COGNITION</span><span aria-hidden="true">+</span><span>BEHAVIOR</span><span aria-hidden="true">→</span><span>DESIGN</span></div>
      <div className="section-width research-inner">
        <div className="research-heading">
          <p className="mono-label">THE HUMAN PERSPECTIVE</p>
          <h2>{en ? <>Attention comes<br /><em>before interaction.</em></> : <>先理解注意力，<br /><em>再定义交互。</em></>}</h2>
          <p>{en ? "My practice begins with a question: how do people see, understand, and act in complex environments? Eye-tracking makes these questions measurable." : "在复杂环境里，人如何看见信息、理解信息并作出行动？我用眼动研究与人因方法，为设计建立可观察、可验证的依据。"}</p>
          <Link to="/projects/conning-display">{en ? "Inside the eye-tracking study" : "走进眼动研究项目"}<ArrowUpRight size={17} /></Link>
        </div>
        <div className="research-studies">
          {studies.map((study, i) => (
            <motion.article key={study.key} className="research-study" initial={reduced ? false : { opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: i * 0.1 }}>
              <div className={`study-graphic graphic-${study.key}`} aria-hidden="true"><i /><i /><i /><i /><span /><b /></div>
              <div className="study-index mono-label"><span>0{i + 1} / {en ? study.name : study.zh}</span><ArrowDownRight size={16} /></div>
              <h3>{en ? study.en : study.title}</h3>
              <p>{en ? study.textEn : study.textZh}</p>
              <span className="study-metric mono-label">{study.metric}</span>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
