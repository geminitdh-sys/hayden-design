import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, Columns3, LayoutGrid, X } from "lucide-react";
import { Link } from "react-router-dom";
import type { ProjectCategory, ShowcaseProject } from "../types/project";
import ProjectArtwork from "./ProjectArtwork";
import SpatialGallery from "./SpatialGallery";
import "./archive-vault.css";
import { LAB_EASE } from "../lib/labMotion";

type Filter = "all" | ProjectCategory;
const categories: { id: Filter; zh: string; en: string }[] = [
  { id: "all", zh: "全部", en: "ALL" },
  { id: "ui", zh: "界面设计", en: "UI & HMI" },
  { id: "product", zh: "产品设计", en: "PRODUCT" },
  { id: "motion", zh: "视频创作", en: "MOTION" },
  { id: "ai", zh: "AI 应用", en: "AI LAB" },
];

export default function ArchiveVault({ projects, en }: { projects: ShowcaseProject[]; en: boolean }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [view, setView] = useState<"gallery" | "list">("gallery");
  const [preview, setPreview] = useState<ShowcaseProject | null>(null);
  const reduced = useReducedMotion();
  const id = useId();
  const shown = filter === "all" ? projects : projects.filter(project => project.categories.includes(filter));
  const transition = { duration: reduced ? 0 : 0.32, ease: LAB_EASE };
  const card = (project: ShowcaseProject, _index?: number, active = true) => <VaultCard project={project} en={en} active={active && !preview} onPreview={setPreview} />;

  return (
    <div className="archive-vault" id="archive-vault">
      <div className="section-width">
        <header className="vault-heading">
          <div>
            <p className="vault-eyebrow"><span aria-hidden="true">+</span> ARCHIVE VAULT / 02</p>
            <h3>{en ? "A wider field of exploration." : "全维作品档案馆。"}</h3>
          </div>
          <p>{en ? "Interfaces, objects, moving images, and intelligent tools. Explore the connections between disciplines." : "从界面、实体产品，到动态影像与智能工具，沿着不同方向，探索设计的更多可能。"}</p>
        </header>

        <div className="vault-toolbar">
          <div className="vault-filters" role="group" aria-label={en ? "Filter projects by category" : "按作品分类筛选"}>
            {categories.map(category => {
              const count = category.id === "all" ? projects.length : projects.filter(project => project.categories.includes(category.id as ProjectCategory)).length;
              return (
                <button key={category.id} type="button" aria-pressed={filter === category.id} aria-controls={`${id}-results`} onClick={() => setFilter(category.id)}>
                  {filter === category.id && <motion.span className="vault-filter-active" layoutId={`${id}-filter`} transition={transition} />}
                  <span className="vault-filter-name">{!en && <span>{category.zh}</span>}<span>{category.en}</span></span>
                  <sup>{String(count).padStart(2, "0")}</sup>
                </button>
              );
            })}
          </div>
          <span className="vault-index-count" aria-live="polite" aria-atomic="true">{String(shown.length).padStart(2, "0")} / {String(projects.length).padStart(2, "0")} {en ? "ENTRIES" : "条目"}</span>
        </div>

        <div id={`${id}-results`} className="vault-results" aria-label={en ? "Project archive" : "作品档案"}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={`${view}-${filter}`} initial={{ opacity: 0, y: reduced ? 0 : 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduced ? 0 : -8 }} transition={transition}>
              {view === "gallery" ? <SpatialGallery projects={shown} en={en} renderCard={card} /> : (
                <div className="vault-bento">
                  {shown.map(project => (
                    <motion.div key={project.slug} className="vault-bento-item" data-tier={project.tier} layout={!reduced} transition={transition}>{card(project)}</motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <footer className="vault-footer">
          <p><span aria-hidden="true">+</span> {en ? "ONE PRACTICE. MULTIPLE PERSPECTIVES." : "一种设计实践，多维探索视角。"}</p>
          <div className="vault-view-switch" role="group" aria-label={en ? "Archive view" : "档案馆视图"}>
            <button type="button" aria-pressed={view === "gallery"} onClick={() => setView("gallery")}>
              {view === "gallery" && <motion.span layoutId={`${id}-view`} transition={transition} />}
              <Columns3 size={15} aria-hidden="true" /><b>{en ? "GALLERY" : "3D 画廊"}</b>{!en && <small>GALLERY</small>}
            </button>
            <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}>
              {view === "list" && <motion.span layoutId={`${id}-view`} transition={transition} />}
              <LayoutGrid size={15} aria-hidden="true" /><b>{en ? "LIST" : "网格索引"}</b>{!en && <small>LIST</small>}
            </button>
          </div>
        </footer>
      </div>
      <AnimatePresence>{preview && <QuickPreview key={preview.slug} project={preview} en={en} close={() => setPreview(null)} />}</AnimatePresence>
    </div>
  );
}

function VaultCard({ project, en, active, onPreview }: { project: ShowcaseProject; en: boolean; active: boolean; onPreview: (project: ShowcaseProject) => void }) {
  const title = en ? project.titleEn : project.titleZh;
  const glow = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--card-x", `${event.clientX - box.left}px`);
    event.currentTarget.style.setProperty("--card-y", `${event.clientY - box.top}px`);
  };
  const content = <>
    <div className="vault-card-art"><ProjectArtwork project={project} en={en} active={active} /><span className="vault-card-number">{project.number.padStart(2, "0")}</span>
      <span className="vault-card-status">{!project.hasDetailPage ? (en ? "PREVIEW" : "预览 / PREVIEW") : project.tier === "flagship" ? (en ? "FLAGSHIP" : "旗舰 / FLAGSHIP") : (en ? "CASE STUDY" : "案例 / CASE")}</span>
    </div>
    <div className="vault-card-copy">
      <div className="vault-card-categories">{project.categories.map(category => <span key={category}>{categories.find(item => item.id === category)?.en}</span>)}</div>
      <div className="vault-card-title"><h4>{title}</h4><ArrowUpRight size={19} aria-hidden="true" /></div>
      <p>{en ? project.descriptionEn : project.descriptionZh}</p>
      <span className="vault-card-action">{project.hasDetailPage ? (en ? "INSPECT CASE" : "查看完整案例") : (en ? "QUICK PREVIEW" : "打开快速预览")}<span aria-hidden="true">↗</span></span>
    </div>
  </>;
  return project.hasDetailPage ? (
    <Link className="vault-card" to={`/projects/${project.slug}`} onPointerMove={glow} aria-label={`${en ? "View full case:" : "查看完整案例："} ${title}`}>{content}</Link>
  ) : (
    <button type="button" className="vault-card" onPointerMove={glow} onClick={() => onPreview(project)} aria-haspopup="dialog" aria-label={`${en ? "Preview:" : "快速预览："} ${title}`}>{content}</button>
  );
}

function QuickPreview({ project, en, close }: { key?: string; project: ShowcaseProject; en: boolean; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const reduced = useReducedMotion();
  useEffect(() => {
    const node = dialog.current;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const oldOverflow = document.body.style.overflow;
    node?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      node?.close();
      document.body.style.overflow = oldOverflow;
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, []);
  return createPortal(
    <motion.dialog ref={dialog} className="vault-preview" aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`} onCancel={event => { event.preventDefault(); close(); }} onClick={event => { if (event.target === event.currentTarget) close(); }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.18, ease: LAB_EASE }}>
      <div className="vault-preview-body">
        <header><span>{en ? "ARCHIVE VAULT / QUICK PREVIEW" : "作品档案馆 / 快速预览"}</span><button autoFocus type="button" onClick={close} aria-label={en ? "Close preview" : "关闭预览"}><X size={20} aria-hidden="true" /></button></header>
        <div className="vault-preview-art"><ProjectArtwork project={project} en={en} /><span>{en ? "CONCEPT PREVIEW / MEDIA TO FOLLOW" : "概念占位 / 影像待更新"}</span></div>
        <div className="vault-preview-copy">
          <p className="vault-eyebrow">{project.categories.map(category => categories.find(item => item.id === category)?.en).join(" / ")} · PREVIEW</p>
          <h3 id={`${id}-title`}>{en ? project.titleEn : project.titleZh}</h3>
          <p id={`${id}-description`}>{en ? project.descriptionEn : project.descriptionZh}</p>
          <div className="vault-preview-note"><span aria-hidden="true">+</span><p>{en ? "This is a reserved space for an upcoming exploration. The animated cover is a visual concept; a full case and final media are not available yet." : "这是为后续探索预留的作品位置。动态封面用于表达视觉概念，完整案例与正式媒体暂未上线。"}</p></div>
          <button type="button" onClick={close}>{en ? "Back to the archive" : "返回作品档案馆"}<span aria-hidden="true">↗</span></button>
        </div>
      </div>
    </motion.dialog>, document.body,
  );
}
