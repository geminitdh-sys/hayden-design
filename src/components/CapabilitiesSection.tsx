import type { ComponentType } from "react";
import { Cpu, Eye, Layout, PenTool } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import "./final-sections.css";

interface Capability {
  id: string;
  number: string;
  titleEn: string;
  titleZh: string;
  descriptionEn: string;
  descriptionZh: string;
  keywordsEn: string[];
  keywordsZh: string[];
  icon: ComponentType<{ className?: string }>;
}

const capabilities: Capability[] = [
  {
    id: "cap-01",
    number: "01",
    titleEn: "Industrial Product & Hardware Form Design",
    titleZh: "工业产品与硬件形态设计",
    descriptionEn: "I focus on product function, structure, installation context, and human interaction in real-use environments, developing hardware design work from external form and structural expression to 3D modeling and rendered presentation.",
    descriptionZh: "关注产品在真实使用环境中的功能、结构、安装方式与人机操作关系，完成从外观形态、结构表达到三维建模与渲染展示的硬件设计工作。",
    keywordsEn: ["Rhino", "UE5", "Structural Expression", "CMF", "Scenario Rendering"],
    keywordsZh: ["Rhino", "UE5", "结构表达", "CMF", "场景化渲染"],
    icon: PenTool,
  },
  {
    id: "cap-02",
    number: "02",
    titleEn: "Complex HMI & Interface System Design",
    titleZh: "复杂 HMI 与界面系统设计",
    descriptionEn: "For high-information-density scenarios such as maritime navigation and industrial monitoring, I organize task flows, information hierarchy, and interface module relationships to build complex HMI design solutions guided by visual attention management.",
    descriptionZh: "面向航海驾驶、工业监控等高信息密度场景，梳理任务流程、信息层级与界面模块关系，构建基于视觉注意力管控的复杂 HMI 界面设计方案。",
    keywordsEn: ["Information Architecture", "Task Scenarios", "Interface Layout", "Conning Display", "Figma"],
    keywordsZh: ["信息架构", "任务场景", "界面布局", "Conning Display", "Figma"],
    icon: Layout,
  },
  {
    id: "cap-03",
    number: "03",
    titleEn: "Human Factors Research & Eye-Tracking Data Analysis",
    titleZh: "人因研究与眼动数据分析",
    descriptionEn: "Using Tobii Pro Lab, I conduct eye-tracking experiment design, AOI definition, and metric export, analyzing fixation duration, fixation count, and task performance across different interface layouts to quantify visual attention distribution and support design evaluation.",
    descriptionZh: "基于 Tobii Pro Lab 进行眼动实验设计、AOI 划分与指标导出，分析不同界面布局下的注视时间、注视次数与任务表现，用数据量化视觉注意力分布并支持设计评价。",
    keywordsEn: ["Tobii Pro Lab", "AOI Analysis", "Fixation Metrics", "Task Performance", "Python"],
    keywordsZh: ["Tobii Pro Lab", "AOI Analysis", "Fixation Metrics", "Task Performance", "Python"],
    icon: Eye,
  },
  {
    id: "cap-04",
    number: "04",
    titleEn: "AI-Assisted Design & Prototype Implementation",
    titleZh: "AI 辅助设计与原型实现",
    descriptionEn: "I use Codex and AI tools to support product concept breakdown, page structure planning, UI prototype generation, and front-end implementation, improving the iteration efficiency from initial ideas to presentable design outcomes.",
    descriptionZh: "使用 Codex 与 AI 工具辅助完成产品概念拆解、页面结构规划、UI 原型生成与前端页面实现，提高从想法到可展示作品的迭代效率。",
    keywordsEn: ["Codex", "Vibe Coding", "React / Vite", "Figma", "UI Prototype"],
    keywordsZh: ["Codex", "Vibe Coding", "React / Vite", "Figma", "UI Prototype"],
    icon: Cpu,
  },
];

export default function CapabilitiesSection({ exhibit = false }: { exhibit?: boolean }) {
  const { language } = useLanguage();

  const labels = {
    en: {
      badge: "Capability Overview",
      title: "Core Capabilities",
      subtitle: "Centered on product form, human factors research, complex HMI interfaces, and AI-assisted prototyping, my practice combines eye-tracking analysis, 3D modeling, parametric design, and front-end implementation to support the full process from research to design iteration."
    },
    zh: {
      badge: "能力概览",
      title: "核心能力",
      subtitle: "围绕产品形态、人因研究、复杂 HMI 界面与 AI 辅助原型构建，结合眼动分析、三维建模、参数化设计与前端实现，推进从研究到设计迭代的完整流程。"
    }
  };

  const t = language === "en" ? labels.en : labels.zh;

  return (
    <section id={exhibit ? undefined : "capabilities"} className="lab-capabilities" aria-labelledby="capabilities-title">
      <div className="section-width">
        <header className="lab-capabilities-heading">
          <div><p className="lab-section-eyebrow"><span aria-hidden="true">+</span>{t.badge}</p><h2 id="capabilities-title">{t.title}</h2></div>
          <p>{t.subtitle}</p>
        </header>
        <div className="lab-capability-grid">
          {capabilities.map(cap => {
            const Icon = cap.icon;
            const keywords = language === "en" ? cap.keywordsEn : cap.keywordsZh;
            return <article key={cap.id} className="lab-capability" aria-labelledby={cap.id + "-title"}>
              <div className="lab-capability-index"><span>CAP / {cap.number}</span><Icon className="lab-capability-icon" /></div>
              <h3 id={cap.id + "-title"}>{language === "en" ? cap.titleEn : cap.titleZh}</h3>
              {exhibit ? <>
                <button className="wall-read" type="button" popoverTarget={cap.id + "-note"}>{language === "en" ? "Read more" : "查看说明"} ↗</button>
                <div id={cap.id + "-note"} popover="auto" className="wall-note">
                  <h3>{language === "en" ? cap.titleEn : cap.titleZh}</h3>
                  <p>{language === "en" ? cap.descriptionEn : cap.descriptionZh}</p>
                  <p>{keywords.join(" · ")}</p>
                  <button type="button" popoverTarget={cap.id + "-note"} popoverTargetAction="hide">{language === "en" ? "Close" : "关闭"}</button>
                </div>
              </> : <p>{language === "en" ? cap.descriptionEn : cap.descriptionZh}</p>}
              <ul>{keywords.map(keyword => <li key={keyword}>{keyword}</li>)}</ul>
            </article>;
          })}
        </div>
      </div>
    </section>
  );
}
