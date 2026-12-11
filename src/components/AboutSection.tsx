import { User, GraduationCap, Target, Wrench, FileText, ArrowRight } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { assetUrl } from "../lib/assetUrl";
import "./final-sections.css";

export default function AboutSection({ exhibit = false }: { exhibit?: boolean }) {
  const { language } = useLanguage();

  const labels = {
    en: {
      badge: "Profile & Academic Background",
      title: "ABOUT HAYDEN",
      tagline: "From mechatronics engineering to industrial design, I explore how technical systems interact with human perception, operation, and experience.",
      p1: "I am Hayden. My undergraduate background in mechatronics engineering trained me to understand structure, control, sensing, and system implementation. Over time, I realized that technical products should not only function correctly, but also be understandable, operable, and usable in real contexts.",
      p2: "This led me to shift toward industrial design during my graduate studies at Ocean University of China. My current focus includes maritime HMI, visual attention, human factors, and interface design for intelligent equipment. I am especially interested in how people perceive information, make decisions, and complete tasks within complex systems.",
      p3: "In my design process, I combine engineering thinking, task analysis, eye-tracking experiments, interface layout research, and tools such as UE5, Python, Figma, and Codex. I aim to translate human factors needs into concrete design variables and move projects from research analysis toward prototypes and presentable outcomes.",
      more: "Explore More About Me",
      download: "Download Design Resume",
      role: "Industrial Design Graduate Student",
      subTitle: "Industrial Design / HMI / UIUX",
      regIndex: "Academic Background Index",
      profile: "Profile",
      pName: "Name",
      pIdent: "Identity",
      edu: "Educational Background",
      edu1Title: "Bachelor of Engineering",
      edu1Desc: "Mechatronic Engineering, Chongqing Technology and Business University",
      edu2Title: "Master of Engineering",
      edu2Desc: "Industrial Design Engineering, Ocean University of China",
      focus: "Primary Focus",
      focusTags: ["Industrial Design", "HMI Design", "UI/UX Design", "Visual Attention", "Prototype Implementation"],
      tools: "Tools"
    },
    zh: {
      badge: "人物简历与学科背景",
      title: "关于谭德海",
      tagline: "从机械电子工程到工业设计，探索技术系统与人的交互关系。",
      p1: "我是谭德海，本科阶段学习机械电子工程，建立了对结构、控制、传感与系统实现的理解。后来我逐渐意识到，许多技术产品不仅需要被制造出来，也需要被人清楚地理解、稳定地操作，并在真实环境中形成良好的使用体验。",
      p2: "因此，我在硕士阶段转向工业设计工程，研究方向集中在船舶 HMI、视觉注意力、人因工程与智能装备界面设计。我的关注点从“功能如何实现”进一步延伸到“人在复杂系统中如何感知信息、做出判断并完成操作”。",
      p3: "在设计过程中，我会结合工程思维、用户任务分析、眼动实验、界面布局研究、UE5 / Python / Figma / Codex 等工具，将人因需求转化为具体的设计变量，并推动方案从研究分析走向原型与展示。",
      more: "更多关于我",
      download: "下载设计简历",
      role: "工业设计专业研究生",
      subTitle: "工业设计 / HMI / UIUX",
      regIndex: "教育背景索引",
      profile: "个人信息",
      pName: "姓名",
      pIdent: "专业身份",
      edu: "学科教育背景",
      edu1Title: "本科：工学学士",
      edu1Desc: "机械电子工程，重庆工商大学",
      edu2Title: "研究生：工学硕士",
      edu2Desc: "工业设计工程，中国海洋大学",
      focus: "研究与设计方向",
      focusTags: ["工业设计", "HMI 设计", "UI/UX 设计", "视觉注意力", "原型实现"],
      tools: "常用工具"
    }
  };

  const t = language === "en" ? labels.en : labels.zh;

  return (
    <section id={exhibit ? undefined : "about"} className="lab-about" aria-labelledby="about-title">
      <div className="section-width">
        <p className="lab-section-eyebrow"><span aria-hidden="true">+</span>{t.badge}</p>
        <div className="lab-about-layout">
          <div className="lab-about-story">
            <h2 id="about-title">{t.title}</h2>
            <p className="lab-about-tagline">{t.tagline}</p>
            {exhibit && <p className="wall-about-focus">{t.focusTags.join(" · ")}</p>}
            <div className="lab-about-narrative">{!exhibit && <p>{t.p1}</p>}<p>{t.p2}</p>{!exhibit && <p>{t.p3}</p>}</div>
            {exhibit && <div className="wall-note" id="about-bio" popover="auto"><h3>{t.title}</h3><p>{t.p1}</p><p>{t.p2}</p><p>{t.p3}</p><button type="button" popoverTarget="about-bio" popoverTargetAction="hide">{language === "en" ? "Close" : "关闭"}</button></div>}
            <div className="lab-about-actions">
              {exhibit ? <button className="wall-read" type="button" popoverTarget="about-bio">{t.more} ↗</button> : <a href="#contact"><span>{t.more}</span><ArrowRight size={16} aria-hidden="true" /></a>}
              <a href={assetUrl("/resume-hayden.pdf")} target="_blank" rel="noopener noreferrer"><FileText size={15} aria-hidden="true" /><span>{language === "en" ? "Download Resume" : "下载简历"}</span></a>
            </div>
          </div>
          <aside className="lab-profile" aria-label={language === "en" ? "Profile index" : "个人档案索引"}>
            <div className="lab-profile-identity">
              <div className="lab-profile-portrait">
                <img src={assetUrl("/self-photo.png")} alt={language === "en" ? "Portrait of Hayden" : "谭德海头像"} loading="lazy" decoding="async" />
                <span aria-hidden="true" />
              </div>
              <div><p className="lab-profile-register">{t.regIndex}</p><h3>{language === "en" ? "Hayden" : "谭德海"}</h3><p className="lab-profile-role">{t.role}</p><p className="lab-profile-subtitle">{t.subTitle}</p></div>
            </div>
            <div className="lab-profile-record">
              <h4><User size={15} aria-hidden="true" />{t.profile}</h4>
              <dl className="lab-profile-fields"><div><dt>{t.pName}</dt><dd>{language === "en" ? "Hayden" : "谭德海"}</dd></div><div><dt>{t.pIdent}</dt><dd>{language === "en" ? "Industrial Design Graduate Student" : "工业设计硕士研究生"}</dd></div></dl>
            </div>
            <div className="lab-profile-record">
              <h4><GraduationCap size={16} aria-hidden="true" />{t.edu}</h4>
              <div className="lab-profile-education"><div><strong>{t.edu1Title}</strong><p>{t.edu1Desc}</p></div><div><strong>{t.edu2Title}</strong><p>{t.edu2Desc}</p></div></div>
            </div>
            <div className="lab-profile-record">
              <h4><Target size={15} aria-hidden="true" />{t.focus}</h4>
              <div className="lab-profile-tags">{t.focusTags.map(item => <span key={item}>{item}</span>)}</div>
            </div>
            <div className="lab-profile-record">
              <h4><Wrench size={15} aria-hidden="true" />{t.tools}</h4>
              <ul className="lab-profile-tools">{["Figma", "Rhino", "3D Max", "Unreal Engine", "Python", "Adobe Illustrator", "Codex"].map(tool => <li key={tool}>{tool}</li>)}</ul>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
