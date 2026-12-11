import { ArrowUpRight } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import "./system-footer.css";
import ContactChannels from "./ContactChannels";
import { assetUrl } from "../lib/assetUrl";

export default function ContactSection({ exhibit = false }: { exhibit?: boolean }) {
  const { language } = useLanguage();
  const en = language === "en";

  return (
    <section id={exhibit ? undefined : "contact"} className="lab-contact" aria-labelledby="contact-title">
      <div className="section-width lab-contact-inner">
        <div className="lab-contact-heading">
          <p className="lab-contact-eyebrow"><span aria-hidden="true">+</span>{en ? "CONTACT / THE NEXT CONVERSATION" : "联系 / 开启下一段对话"}</p>
          <h2 id="contact-title">{en ? <>Engineering thinking. <br />Human factors. <br /><em>Real-world projects.</em></> : <>把工程背景、<br />人因研究与界面设计，<br /><em>带入真实项目。</em></>}</h2>
        </div>
        <div className="lab-contact-invitation">
          <p>{en ? "My interests include industrial equipment, intelligent cockpit systems, maritime HMI, complex information interfaces, and AI-assisted prototyping. I’m open to internship opportunities, full-time roles, portfolio discussions, and interdisciplinary design collaborations." : "我关注工业装备、智能座舱、Maritime HMI、复杂信息界面与 AI 辅助原型设计。无论是实习、全职岗位、作品集交流，还是跨学科设计合作，都欢迎联系我。"}</p>
          <ContactChannels />
          <div className="lab-contact-meta"><span>{en ? "QINGDAO / ZHAOQING" : "青岛 / 肇庆"}</span><span>{en ? "PRODUCT · HMI · UI/UX" : "产品设计 · HMI · UI/UX"}</span></div>
        </div>
      </div>
      <a className="runway-credits" href={assetUrl("model-credits.html#" + (en ? "en" : "zh"))}>{en ? "Portrait model credits" : "粒子肖像 · 模型鸣谢"} <ArrowUpRight size={12} /></a>
    </section>
  );
}
