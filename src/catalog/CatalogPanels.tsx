import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { ArrowLeft, ArrowUpRight, Maximize2, Play, Plus } from "lucide-react";
import { assetUrl } from "../lib/assetUrl";
import { SHELVES, casePath, getShelf, localized, type CatalogItem, type Language } from "./data";
import { getArtworkDataUrl } from "./artwork";
import "./catalog-panels.css";

type SelectCase = (item: CatalogItem, source: HTMLElement) => void;

function mediaSource(button: HTMLButtonElement) {
  return button.querySelector<HTMLElement>("[data-catalog-cover]") ?? button;
}

/** The same fallback artwork is used on the wall, in the index and by the Flyer. */
export function CatalogArtwork({ item, language, className = "" }: {
  key?: string;
  item: CatalogItem;
  language: Language;
  className?: string;
}) {
  const fallback = useMemo(() => getArtworkDataUrl(item, language), [item, language]);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const shelf = getShelf(item.shelf);
  const source = item.cover && failedUrl !== item.cover ? assetUrl(item.cover) : fallback;
  return (
    <div className={`catalog-artwork ${className}`} data-catalog-cover="" style={{ aspectRatio: `${shelf.width} / ${shelf.height}` }}>
      <img src={source} alt={localized(item.title, language)} loading="lazy" decoding="async"
        onError={() => { if (item.cover) setFailedUrl(item.cover); }} />
    </div>
  );
}

function CatalogCard({ item, language, onSelect }: { key?: string; item: CatalogItem; language: Language; onSelect: SelectCase }) {
  const en = language === "en";
  return (
    <button className="catalog-index-card" type="button" data-catalog-item={item.id} onClick={event => onSelect(item, mediaSource(event.currentTarget))}
      aria-label={`${en ? "View case" : "查看案例"} · ${localized(item.title, language)}`}>
      <div className="catalog-card-image">
        <CatalogArtwork item={item} language={language} />
        {!item.cover && <span className="catalog-preview-label">{en ? "PREVIEW" : "概念预览"}</span>}
        <span className="catalog-card-open" aria-hidden="true">{item.shelf === "video" ? <Play size={17} /> : <ArrowUpRight size={19} />}</span>
      </div>
      <span className="catalog-card-caption">
        <span className="catalog-code">{item.code}</span>
        <span className="catalog-card-name">{localized(item.title, language)}</span>
        <span className="catalog-card-year">{item.duration || item.year}</span>
      </span>
      <span className="catalog-card-subtitle">{localized(item.subtitle, language)}</span>
    </button>
  );
}

export function CatalogList({ language, onSelect, inRunway = false }: { language: Language; onSelect: SelectCase; inRunway?: boolean }) {
  const en = language === "en";
  const count = SHELVES.reduce((total, shelf) => total + shelf.items.length, 0);
  const Heading = inRunway ? "h2" : "h1";
  return (
    <section id="list" className="catalog-panel catalog-list-panel" tabIndex={-1} aria-labelledby="catalog-list-title">
      <header className="catalog-list-heading">
        <div>
          <p className="catalog-eyebrow">HAYDEN / {en ? "WORK ARCHIVE" : "作品档案"}</p>
          <Heading id="catalog-list-title" tabIndex={-1}>{en ? "Work index." : "作品索引。"}</Heading>
        </div>
        <p className="catalog-list-intro">{en ? "Three ways of seeing. One considered practice." : "从界面、实体到动态影像，探索设计的不同尺度。"}
          <span>{String(count).padStart(2, "0")} {en ? "ENTRIES / 03 SHELVES" : "条目 / 03 个展架"}</span>
        </p>
      </header>
      <div className="catalog-shelf-columns">
        {SHELVES.map(shelf => (
          <section className="catalog-index-shelf" key={shelf.id} aria-labelledby={`catalog-shelf-${shelf.id}`}
            style={{ "--catalog-accent": shelf.accent } as CSSProperties}>
            <header className="catalog-shelf-column-heading">
              <span className="catalog-code">// {String(shelf.index).padStart(2, "0")}</span>
              <h2 id={`catalog-shelf-${shelf.id}`}>{localized(shelf.title, language)}</h2>
              <span className="catalog-shelf-count">{String(shelf.items.length).padStart(2, "0")}</span>
            </header>
            <div className="catalog-index-items">
              {shelf.items.map(item => <CatalogCard key={item.id} item={item} language={language} onSelect={onSelect} />)}
            </div>
          </section>
        ))}
      </div>
      {!inRunway && <footer className="catalog-index-footer"><span>HAYDEN + DESIGN</span><span>{en ? "END OF INDEX / KEEP EXPLORING" : "索引结束 / 探索继续"}</span></footer>}
    </section>
  );
}

export function CatalogDetail({ item, language, onSelect, onBack, onViewInRoom, mediaRef, entering }: {
  key?: string;
  item: CatalogItem;
  language: Language;
  onSelect: SelectCase;
  onBack: () => void;
  onViewInRoom: () => void;
  mediaRef: RefObject<HTMLDivElement | null>;
  entering: boolean;
}) {
  const en = language === "en";
  const shelf = getShelf(item.shelf);
  const title = localized(item.title, language);
  const fallback = useMemo(() => getArtworkDataUrl(item, language), [item, language]);
  const [failedVideo, setFailedVideo] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const showVideo = item.videoUrl && failedVideo !== item.videoUrl;
  const related = shelf.items.filter(other => other.id !== item.id);
  const mediaStyle: CSSProperties = { aspectRatio: showVideo ? "16 / 9" : `${shelf.width} / ${shelf.height}` };
  useEffect(() => {
    const player = videoRef.current;
    return () => { player?.pause(); };
  }, [item.id, item.videoUrl]);

  return (
    <section id="page" className={`catalog-panel catalog-case-panel${entering ? " is-entering" : ""}`}
      tabIndex={-1} aria-labelledby="catalog-case-title" data-case={item.id} style={{ "--catalog-accent": shelf.accent } as CSSProperties}>
      <div className="catalog-case-topbar">
        <button type="button" className="catalog-text-action" onClick={onBack}><ArrowLeft size={16} />{en ? "Back to the archive" : "返回作品展架"}</button>
        <span className="catalog-case-locator">{String(shelf.index).padStart(2, "0")} / {item.code} <span>·</span> {en ? "CASE NOTES" : "设计记录"}</span>
      </div>
      <div className="catalog-case-layout">
        <div className="catalog-case-visual">
          <div className="catalog-case-media" ref={mediaRef} style={mediaStyle} data-catalog-cover="">
            {showVideo ? <video key={item.videoUrl} ref={videoRef} controls playsInline preload="none" poster={item.cover ? assetUrl(item.cover) : fallback}
              src={assetUrl(item.videoUrl!)} muted={item.muted}
              aria-label={`${title} · ${en ? "Video" : "视频"}`} onError={() => setFailedVideo(item.videoUrl)}>
              {en ? "Your browser does not support this video." : "当前浏览器不支持播放此视频。"}
            </video> : <CatalogArtwork item={item} language={language} />}
          </div>
          {(item.shelf === "video" || item.videoUrl) && !showVideo && <p className="catalog-video-pending"><Play size={13} aria-hidden="true" />
            {failedVideo === item.videoUrl && item.videoUrl
              ? (en ? "Video unavailable. Preview artwork shown." : "视频暂时无法播放，当前展示预览画面。")
              : (en ? "Motion preview / video coming soon" : "动态影像预览 / 视频待补充")}
          </p>}
          <div className="catalog-case-media-meta">
            <span>{item.code} // {en ? "PROJECT STUDY" : "项目研究"}</span>
            <button type="button" className="catalog-text-action" onClick={onViewInRoom}><Maximize2 size={13} />{en ? "View in gallery" : "在展架中查看"}</button>
          </div>
          {item.modelCredit && <p className="catalog-model-credit">
            {en ? "Adapted from a 3D model by " : "三维模型原作 · "}
            <a href={item.modelCredit.source} target="_blank" rel="noopener noreferrer">{item.modelCredit.author}</a>
            {" · "}<a href={item.modelCredit.licenseUrl} target="_blank" rel="noopener noreferrer">{item.modelCredit.license}</a>
          </p>}
        </div>
        <article className="catalog-case-copy">
          <p className="catalog-eyebrow">{localized(shelf.title, language)} <span>/</span> {item.year}</p>
          <h1 id="catalog-case-title" tabIndex={-1}>{title}</h1>
          <p className="catalog-case-subtitle">{localized(item.subtitle, language)}</p>
          <dl className="catalog-case-metadata">
            <div><dt>{en ? "ROLE" : "职责 / ROLE"}</dt><dd>{localized(item.role, language)}</dd></div>
            <div><dt>{en ? "TOOLS" : "工具 / TOOLS"}</dt><dd>{item.tools.join(" · ")}</dd></div>
            {item.duration && <div><dt>{en ? "DURATION" : "时长 / DURATION"}</dt><dd>{item.duration}</dd></div>}
          </dl>
          <p className="catalog-case-summary">{localized(item.summary, language)}</p>
          {item.exhibitLink && <a className="catalog-complete-case" href={assetUrl(item.exhibitHref ?? casePath(item, language))}>{localized(item.exhibitLink, language)}<ArrowUpRight size={17} /></a>}
          <div className="catalog-case-accordions">
            {item.accordions.map((accordion, index) => <details key={`${item.id}-${accordion.id}`} open={index === 0}>
              <summary><span className="catalog-accordion-number">{String(index + 1).padStart(2, "0")}</span><span>{localized(accordion.title, language)}</span><Plus size={15} aria-hidden="true" /></summary>
              <div className="catalog-accordion-body"><p>{localized(accordion.body, language)}</p></div>
            </details>)}
          </div>
          {item.caseHref && (!item.exhibitLink || item.exhibitHref) && <a className="catalog-complete-case" href={assetUrl(casePath(item, language))}>{en ? "Read the full case study" : "阅读完整案例"}<ArrowUpRight size={17} /></a>}
        </article>
      </div>
      <section className="catalog-related" aria-labelledby="catalog-related-title">
        <div className="catalog-related-heading">
          <div><p className="catalog-eyebrow">{en ? "CONTINUE EXPLORING" : "继续探索"}</p><h2 id="catalog-related-title">{en ? "More in this shelf." : "同一展架，更多探索。"}</h2></div>
          <span className="catalog-related-index">MORE IN THIS SHELF / {String(shelf.index).padStart(2, "0")}</span>
        </div>
        <div className="catalog-related-items">{related.map(other => <CatalogCard key={other.id} item={other} language={language} onSelect={onSelect} />)}</div>
      </section>
    </section>
  );
}
