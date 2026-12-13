import { Component, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, ArrowUpRight, LayoutGrid, List } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { assetUrl } from "../lib/assetUrl";
import Capabilities from "../components/CapabilitiesSection";
import About from "../components/AboutSection";
import Contact from "../components/ContactSection";
import { CatalogList } from "./CatalogPanels";
import { SHELVES, casePath, localized, type CatalogItem } from "./data";
import { chapterAt, clamp, closestStop, stops, WINGS, WORK_END, shelfProgress } from "./runwayMath";
import type { CorridorHandle } from "./CorridorScene";
import "./catalog.css";

const Corridor = lazy(() => import("./CorridorScene"));
const panels = [Capabilities, About, Contact];
type Props = {
  root: RefObject<HTMLElement>; reading: boolean; mobile: boolean; failed: boolean;
  setList: (list: boolean) => void; onFailure: () => void;
};
class RoomBoundary extends Component<{onFailure: () => void; children: ReactNode}, {failed: boolean}> {
  declare props: {onFailure: () => void; children: ReactNode};
  state = {failed: false};
  static getDerivedStateFromError() { return {failed: true}; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}
const quiet = () => {};

export default function RunwayExhibition({root, reading, mobile, failed, setList, onFailure}: Props) {
  const {language} = useLanguage();
  const en = language === "en";
  const motionPreference = useMemo(() => matchMedia("(prefers-reduced-motion: reduce)"), []);
  const [reduced, setReduced] = useState(motionPreference.matches);
  useEffect(() => {
    const changed = () => setReduced(motionPreference.matches);
    motionPreference.addEventListener("change", changed);
    return () => motionPreference.removeEventListener("change", changed);
  }, [motionPreference]);
  const corridor = useRef<CorridorHandle>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const [walkChapter, setChapter] = useState<ReturnType<typeof chapterAt>>("uiux");
  const [focus, setFocus] = useState<CatalogItem | null>(null);
  const [hover, setHover] = useState<CatalogItem | null>(null);
  const [ready, setReady] = useState(false);
  const chapter = focus?.shelf ?? walkChapter;
  const lastChapter = useRef(walkChapter);
  const pointerLabel = useRef<HTMLSpanElement>(null);
  const lastProgress = useRef(0);
  const runwayBounds = useRef({top:0,distance:1});
  const previousReading = useRef(reading);
  const restoredY = useRef<number | null>(null);
  const pending = useRef<number | null>(null);
  const firstLayout = useRef(true);
  const walls = useMemo(() => WINGS.map(() => {
    const el = document.createElement("article");
    el.className = "runway-wall";
    el.inert = true;
    return el;
  }), []);
  const wing = WINGS.find(w => w.id === chapter);
  const endHall = !!wing || chapter === "threshold" || chapter === "panorama";
  const shelf = SHELVES.find(s => s.id === chapter) ?? SHELVES[2];
  useLayoutEffect(() => {
    root.current?.style.setProperty("--runway-height", Math.min(950, Math.max(750, stops.length * 50)) + "svh");
  }, [root]);

  useLayoutEffect(() => {
    const section = root.current!;
    const measure = () => {
      const box = section.getBoundingClientRect();
      runwayBounds.current = {top: window.scrollY+box.top, distance: Math.max(1,box.height-section.firstElementChild!.clientHeight)};
      corridor.current?.refresh();
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(section); observer.observe(section.firstElementChild!);
    return () => observer.disconnect();
  }, [root,reading]);
  const target = useCallback(() => clamp((window.scrollY-runwayBounds.current.top)/runwayBounds.current.distance), []);
  const scroll = useCallback((p: number, smooth: boolean) => {
    const box = root.current!.getBoundingClientRect();
    const distance = box.height - root.current!.firstElementChild!.clientHeight;
    const animate = smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({top: window.scrollY + box.top + clamp(p) * distance, behavior: animate ? "smooth" : "instant"});
  }, [root]);
  const runway = useMemo(() => ({walls, target, scroll, onFrame(p: number) {
    lastProgress.current = p;
    const el = viewport.current;
    el?.style.setProperty("--work-ui",String(clamp((WORK_END-p)/.024)));
    el?.style.setProperty("--end-ui",String(clamp((p-WORK_END)/.026)));
    const next = chapterAt(p);
    if (next !== lastChapter.current) { lastChapter.current = next; setChapter(next); }
  }}), [walls, target, scroll]);
  const nearestReadingStop = useCallback(() => {
    const line = innerHeight * .38;
    let nearest = lastProgress.current, distance = Infinity;
    for (const stop of stops) {
      const el = root.current?.querySelector<HTMLElement>(`[data-catalog-item="${stop.id}"], #${stop.id}`);
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      const gap = Math.max(rect.top - line, line - rect.bottom, 0);
      if (gap < distance) { nearest = stop.progress; distance = gap; }
    }
    return nearest;
  }, [root]);
  const changeView = (toList: boolean) => {
    if (reading === toList) return;
    pending.current = reading ? (restoredY.current === window.scrollY ? lastProgress.current : nearestReadingStop()) : target();
    setList(toList);
  };

  useLayoutEffect(() => {
    if (firstLayout.current) {
      firstLayout.current = false;
      if (reading && WINGS.some(w => "#" + w.id === location.hash)) {
        document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:"instant"});
      }
    }
    if (previousReading.current === reading) return;
    previousReading.current = reading;
    setFocus(null); setHover(null); setReady(false);
    const p = pending.current ?? lastProgress.current;
    pending.current = null;
    // A breakpoint change above the museum must leave the visitor on the hero.
    if (root.current!.getBoundingClientRect().top > innerHeight * .45) return;
    if (reading) {
      lastProgress.current = p;
      const id = closestStop(p).id;
      const el = root.current!.querySelector<HTMLElement>(`[data-catalog-item="${id}"], #${id}`);
      el?.scrollIntoView({block: WINGS.some(w => w.id === id) ? "start" : "center", behavior:"instant"});
      restoredY.current = window.scrollY;
    } else scroll(p, false);
  }, [reading, root, scroll]);

  useEffect(() => {
    const update = () => {
      if (!reading) corridor.current?.refresh();
      else if (restoredY.current !== window.scrollY) lastProgress.current = nearestReadingStop();
    };
    window.addEventListener("scroll", update, {passive:true});
    return () => window.removeEventListener("scroll", update);
  }, [reading, nearestReadingStop]);

  const open = (item: CatalogItem) => {
    window.location.assign(assetUrl(casePath(item, language)));
  };
  const onHover = (item: CatalogItem | null, point: {x:number; y:number} | null) => {
    setHover(item);
    if (point && pointerLabel.current && viewport.current) {
      const rect = viewport.current.getBoundingClientRect();
      pointerLabel.current.style.left = point.x - rect.left + "px";
      pointerLabel.current.style.top = point.y - rect.top + "px";
    }
  };
  const selectShelf = (index: number) => scroll(shelfProgress[index], true);
  const fallbackToList = () => {
    pending.current = target();
    onFailure();
  };
  return <div ref={viewport} className={"catalog-app lab-home runway-exhibition" + (reading ? " runway-reading" : "")}
    data-chapter={chapter} data-wing={endHall} style={{"--catalog-accent": wing ? "#0d6941" : shelf.accent} as CSSProperties}>
    {reading ? <>
      <CatalogList language={language} onSelect={open} inRunway />
      <div className="runway-list-walls">{panels.map((Panel, i) => <div key={WINGS[i].id} className="runway-list-wall"><Panel /></div>)}</div>
    </> : <>
      {WINGS.map((w, i) => {
        const Panel = panels[i];
        return createPortal(<>
          <div className="runway-wall-face"><Panel exhibit /></div>
          <button className="runway-wall-cover" type="button" onClick={() => scroll(w.center,true)}
            aria-label={en ? "Focus "+w.en : "近看"+w.zh}>
            <span className="wall-cover-type"><span className="wall-edition">0{i+1} / 03</span>
            <strong>{en ? w.en : w.zh}</strong>
            <span className="wall-cover-foot">{en ? "View exhibit" : "近看展板"} <ArrowUpRight size={18}/></span></span>
          </button>
        </>, walls[i], w.id);
      })}
      <RoomBoundary onFailure={fallbackToList}><Suspense fallback={null}>
        <Corridor ref={corridor} embedded runway={runway} language={language} reducedMotion={reduced} active
          onShelfChange={quiet} onFocusChange={setFocus} onHover={onHover} onOpen={open} onReady={() => setReady(true)} onError={fallbackToList} />
      </Suspense></RoomBoundary>
      <div className="catalog-grain" aria-hidden="true" />
      <nav inert={endHall} className="catalog-shelf-switcher" aria-label={en ? "Work galleries" : "作品展区"}>
        {SHELVES.map((s, i) => <button type="button" key={s.id} aria-pressed={s.id === chapter} onClick={() => selectShelf(i)}><span>0{i + 1}</span>{localized(s.title, language)}</button>)}
      </nav>
      <div inert={endHall} className="catalog-arrows"><button type="button" aria-label={en ? "Previous exhibit" : "上一展位"} onClick={() => corridor.current?.step(-1)}><ArrowLeft size={18} /></button>
        <button type="button" aria-label={en ? "Next exhibit" : "下一展位"} onClick={() => corridor.current?.step(1)}><ArrowRight size={18} /></button></div>
      <div aria-hidden={endHall} className="catalog-caption">
        <p className="catalog-kicker">{`SHELF 0${shelf.index} // ${shelf.kicker}`}</p>
        <h2>{localized(shelf.title, language)}</h2>
      </div>
      <nav className="runway-end-index" inert={!endHall} aria-label={en ? "End gallery" : "尽头展厅"}>
        <span>{en ? "End gallery" : "尽头展厅"}</span>
        {WINGS.map((w,i) => <button type="button" key={w.id} aria-current={w.id===chapter ? "location" : undefined}
          onClick={() => scroll(w.center,true)}><small>0{i+1}</small>{en ? w.en : w.zh}</button>)}
      </nav>
      {focus && <div className="catalog-focus-actions"><button type="button" aria-label={en ? "Back to the corridor" : "返回漫游"} onClick={() => corridor.current?.exitFocus()}><ArrowLeft size={16} /></button>
        <button type="button" onClick={() => open(focus)}>{en ? "View case" : "查看案例"} <ArrowUpRight size={15} /></button></div>}
      <span ref={pointerLabel} hidden={!hover || !!focus} aria-hidden="true" className="catalog-hover-pill">{en ? "VIEW CASE →" : "查看案例 →"}</span>
      <div className="catalog-keyboard-index">{!endHall && shelf.items.map(item => <a key={item.id} href={assetUrl(casePath(item, language))}>{localized(item.title, language)}</a>)}</div>
      {!ready && <div className="runway-loading" role="status">{en ? "Entering the gallery" : "正在进入作品画廊"}</div>}
      <p className="catalog-hint">{en ? "Scroll or drag sideways to explore the gallery" : "滚动滚轮或横向拖拽，漫游画廊"}</p>
    </>}
    {!mobile && <div className="catalog-view-switch" role="group" aria-label={en ? "Display mode" : "展示方式"}>
      <button type="button" disabled={failed} aria-pressed={!reading} onClick={() => changeView(false)}><LayoutGrid size={13} />{en ? "Gallery" : "画廊"}</button>
      <button type="button" aria-pressed={reading} onClick={() => changeView(true)}><List size={13} />{en ? "List" : "列表"}</button>
    </div>}
  </div>;
}
