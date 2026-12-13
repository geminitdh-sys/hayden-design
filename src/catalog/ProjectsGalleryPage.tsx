import { Component, Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, LayoutGrid, List, RotateCcw } from "lucide-react";
import { useReducedMotion } from "motion/react";
import Navbar from "../components/Navbar";
import { useLanguage } from "../context/LanguageContext";
import { assetUrl } from "../lib/assetUrl";
import { ITEMS, SHELVES, getItem, getShelf, localized, type CatalogItem, type ShelfId } from "./data";
import { getArtworkDataUrl } from "./artwork";
import { CatalogDetail, CatalogList } from "./CatalogPanels";
import type { CorridorHandle } from "./CorridorScene";

const CorridorScene = lazy(() => import("./CorridorScene"));
type Rect = { left: number; top: number; width: number; height: number };
type Route = { mode: "gallery" | "list" | "detail"; id?: string };
const readRoute = (): Route => {
  const hash = window.location.hash;
  if (hash === "#list") return { mode: "list" };
  if (hash.startsWith("#case/")) {
    const id = hash.slice(6);
    if (getItem(id)) return { mode: "detail", id };
  }
  return { mode: "gallery" };
};

class CorridorBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  declare props: { children: ReactNode; onError: () => void };
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function ProjectsGalleryPage({ embedded = false }: { embedded?: boolean }) {
  const { language } = useLanguage();
  const en = language === "en";
  const reducedMotion = !!useReducedMotion();
  const [route, setRoute] = useState<Route>(() => embedded ? { mode: "gallery" } : readRoute());
  const container = useRef<HTMLDivElement>(null);
  const [shelfId, setShelfId] = useState<ShelfId>("uiux");
  const [focused, setFocused] = useState<CatalogItem | null>(null);
  const [hover, setHover] = useState<{ item: CatalogItem; x: number; y: number } | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [entering, setEntering] = useState(false);
  const corridor = useRef<CorridorHandle>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const pendingFlyer = useRef<{ id: string; rect: Rect } | null>(null);
  const origin = useRef<"gallery" | "list">("gallery");
  const returnFocus = useRef<HTMLElement | null>(null);
  const returnItemId = useRef<string | null>(null);
  const listScroll = useRef(0);
  const routeRef = useRef(route);
  const shelf = getShelf(shelfId);
  const item = route.id ? getItem(route.id) : undefined;
  routeRef.current = route;

  const navigate = useCallback((next: Route, replace = false, state: Record<string, unknown> = {}) => {
    const hash = next.mode === "detail" ? `#case/${next.id}` : `#${next.mode}`;
    if (!embedded) window.history[replace ? "replaceState" : "pushState"](state, "", hash);
    setRoute(next);
    setHover(null);
  }, [embedded]);

  const openCase = useCallback((selected: CatalogItem, rect: Rect, source?: HTMLElement) => {
    if (routeRef.current.mode !== "detail") {
      origin.current = routeRef.current.mode;
      returnFocus.current = source ?? document.querySelector<HTMLElement>(".catalog-focus-actions button:last-child");
      returnItemId.current = selected.id;
      listScroll.current = document.getElementById("list")?.scrollTop ?? 0;
    }
    pendingFlyer.current = { id: selected.id, rect };
    setEntering(!reducedMotion);
    navigate({ mode: "detail", id: selected.id }, routeRef.current.mode === "detail", { catalogCase: true, origin: origin.current });
  }, [navigate, reducedMotion]);

  const openFromElement = useCallback((selected: CatalogItem, element: HTMLElement) => {
    openCase(selected, element.getBoundingClientRect(), element.closest<HTMLElement>("button") ?? element);
  }, [openCase]);
  const onHover = useCallback((selected: CatalogItem | null, point: { x: number; y: number } | null) => {
    const bounds = embedded ? container.current?.getBoundingClientRect() : null;
    setHover(selected && point ? { item: selected, x: point.x - (bounds?.left ?? 0), y: point.y - (bounds?.top ?? 0) } : null);
  }, [embedded]);
  const onReady = useCallback(() => setReady(true), []);
  const onError = useCallback(() => {
    setFailed(true);
    if (routeRef.current.mode === "gallery") navigate({ mode: "list" }, true);
  }, [navigate]);

  const showGallery = useCallback(() => {
    if (failed) { navigate({ mode: "list" }); return; }
    navigate({ mode: "gallery" });
    if (item) corridor.current?.focusItem(item.id);
  }, [navigate, item, failed]);
  const closeCase = useCallback(() => {
    pendingFlyer.current = null;
    if (!embedded && window.history.state?.catalogCase) window.history.back();
    else navigate({ mode: origin.current }, true);
  }, [navigate, embedded]);

  useEffect(() => {
    if (embedded) return;
    const onHistory = () => {
      pendingFlyer.current = null;
      setEntering(false);
      setRoute(readRoute());
      setHover(null);
    };
    window.addEventListener("popstate", onHistory);
    window.addEventListener("hashchange", onHistory);
    return () => {
      window.removeEventListener("popstate", onHistory);
      window.removeEventListener("hashchange", onHistory);
    };
  }, [embedded]);

  // Browser history and direct case links can return to the gallery after the
  // WebGL renderer has failed. Keep every such route usable through the index.
  useEffect(() => {
    if (failed && route.mode === "gallery") navigate({ mode: "list" }, true);
  }, [failed, route.mode, navigate]);

  useEffect(() => {
    if (embedded) return;
    document.title = item ? `${localized(item.title, language)} · HAYDEN DESIGN` : `${en ? "Work collection" : "作品陈列"} · HAYDEN DESIGN`;
  }, [item, language, en, embedded]);

  useEffect(() => {
    if (route.mode !== "detail") return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (embedded) {
        const bounds = container.current?.getBoundingClientRect();
        if (!bounds || bounds.bottom <= 0 || bounds.top >= window.innerHeight || !(event.target instanceof Node) || !container.current?.contains(event.target)) return;
      }
      event.preventDefault(); closeCase();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [route.mode, closeCase, embedded]);

  useLayoutEffect(() => {
    if (route.mode !== "detail" || !item) {
      setEntering(false);
      if (route.mode === "list") {
        const list = document.getElementById("list");
        if (list) list.scrollTop = listScroll.current;
      }
      // Fragment navigation focuses #list after popstate. Restore the meaningful
      // trigger on the next frame, once that native navigation has completed.
      const restoreFrame = requestAnimationFrame(() => {
        if (returnFocus.current?.isConnected) returnFocus.current.focus({ preventScroll: true });
        else if (returnItemId.current) {
          const restored = route.mode === "list"
            ? document.querySelector<HTMLElement>(`#list [data-catalog-item="${returnItemId.current}"]`)
            : document.querySelector<HTMLElement>(".catalog-focus-actions button:last-child, .catalog-view-switch button");
          restored?.focus({ preventScroll: true });
        }
      });
      return () => cancelAnimationFrame(restoreFrame);
    }
    const page = document.getElementById("page");
    if (page) { page.scrollTop = 0; page.focus({ preventScroll: true }); }
    const target = mediaRef.current;
    const pending = pendingFlyer.current;
    pendingFlyer.current = null;
    if (!target || !pending || pending.id !== item.id || reducedMotion || typeof Element.prototype.animate !== "function") {
      setEntering(false);
      return;
    }
    const from = pending.rect;
    const to = target.getBoundingClientRect();
    if (from.width < 1 || from.height < 1 || to.width < 1 || to.height < 1) { setEntering(false); return; }
    const flyer = document.createElement("div");
    flyer.className = "catalog-flyer";
    flyer.setAttribute("aria-hidden", "true");
    Object.assign(flyer.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
    const image = document.createElement("img");
    const fallback = getArtworkDataUrl(item, language);
    image.src = item.cover ? assetUrl(item.cover) : fallback;
    image.alt = "";
    image.onerror = () => { image.onerror = null; image.src = fallback; };
    flyer.appendChild(image);
    document.body.appendChild(flyer);
    const animation = flyer.animate([
      { transform: "translate(0, 0) scale(1, 1)", opacity: 1 },
      { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width}, ${to.height / from.height})`, opacity: 1 },
    ], { duration: 300, easing: "cubic-bezier(.25,.75,.25,1)", fill: "both" });
    const finish = () => { flyer.remove(); setEntering(false); };
    animation.onfinish = finish;
    // Resize can move the target mid-flight; finish in its new responsive layout.
    const onResize = () => { animation.cancel(); finish(); };
    window.addEventListener("resize", onResize, { once: true });
    return () => { animation.onfinish = null; animation.cancel(); flyer.remove(); window.removeEventListener("resize", onResize); };
  }, [route.mode, route.id, item, language, reducedMotion]);

  const jumpShelf = (id: ShelfId) => {
    setHover(null);
    corridor.current?.gotoShelf(id);
  };
  const inspectFocused = () => {
    if (!focused) return;
    const rect = corridor.current?.getItemRect(focused.id);
    if (rect) openCase(focused, rect);
  };
  const galleryActive = route.mode === "gallery" && !failed;

  return (
    <div ref={container} className={`lab-home catalog-app${embedded ? " catalog-embedded" : ""}`} data-view={route.mode} data-reduced-motion={reducedMotion} style={{ "--catalog-accent": shelf.accent } as CSSProperties}>
      {!embedded && <Navbar page="projects" onProjectsClick={showGallery} />}
      <div className="catalog-grain" aria-hidden="true" />
      <main id="gallery" className="catalog-gallery" aria-label={en ? "Interactive circular design gallery" : "交互式环形作品画廊"} aria-hidden={!galleryActive} inert={!galleryActive}>
        {!failed && <CorridorBoundary onError={onError}><Suspense fallback={null}>
          <CorridorScene ref={corridor} embedded={embedded} language={language} reducedMotion={reducedMotion} active={galleryActive}
            onShelfChange={setShelfId} onFocusChange={setFocused} onHover={onHover} onOpen={openCase} onReady={onReady} onError={onError} />
        </Suspense></CorridorBoundary>}
      </main>

      {galleryActive && <div className="catalog-gui" data-focused={!!focused}>
        <div className="catalog-topline"><span>HAYDEN / SELECTED WORKS</span><span>{ITEMS.length} {en ? "STUDIES" : "项探索"} · {String(SHELVES.length).padStart(2, "0")} {en ? "SHELVES" : "个展架"}</span></div>
        <nav className="catalog-shelf-switcher" aria-label={en ? "Jump to a shelf" : "快速切换展架"}>
          {SHELVES.map(currentShelf => <button key={currentShelf.id} type="button" aria-pressed={shelfId === currentShelf.id} onClick={() => jumpShelf(currentShelf.id)}>
            <span>{String(currentShelf.index).padStart(2, "0")}</span>{localized(currentShelf.title, language)}
          </button>)}
        </nav>
        <div className="catalog-arrows" aria-label={en ? "Walk through the gallery" : "漫游画廊"}>
          <button type="button" aria-label={en ? "Previous position" : "向前一个位置"} onClick={() => corridor.current?.step(-1)}><ArrowLeft size={19} /></button>
          <button type="button" aria-label={en ? "Next position" : "向后一个位置"} onClick={() => corridor.current?.step(1)}><ArrowRight size={19} /></button>
        </div>
        <div className="catalog-caption">
          <p className="catalog-kicker">SHELF {String(shelf.index).padStart(2, "0")} <span>//</span> {shelf.kicker}</p>
          {embedded ? <h2>{localized(shelf.title, language)}</h2> : <h1>{localized(shelf.title, language)}</h1>}
          <div className="catalog-caption-bottom"><span className="catalog-remark">{en ? "An archive of considered design." : "从人的使用情境，走向设计。"}</span>
            <button className="catalog-text-link" type="button" onClick={() => { listScroll.current = 0; navigate({ mode: "list" }); }}>{en ? "EXPLORE THE INDEX" : "浏览全部作品"}<ArrowUpRight size={15} /></button>
          </div>
        </div>
        <div className="catalog-hint"><p>{focused ? en ? "CLICK AGAIN TO VIEW THE CASE" : "再次点击展板，查看案例" : embedded ? en ? "DRAG SIDEWAYS OR USE THE ARROWS" : "横向拖拽或点击箭头，漫游画廊" : en ? "SCROLL OR DRAG TO WALK" : "滚动或拖拽，沿走廊漫游"}</p><p>{focused ? en ? "ESC OR CLICK AWAY TO STEP BACK" : "ESC 或点击空白，返回漫游" : embedded ? en ? "SCROLL DOWN TO KEEP EXPLORING" : "向下滚动，继续浏览" : en ? "CLICK A WORK TO LOOK CLOSER" : "点击作品，靠近观察"}</p></div>
        {focused && <div className="catalog-focus-actions"><button type="button" onClick={() => corridor.current?.exitFocus()} aria-label={en ? "Return to walking" : "返回漫游"}><RotateCcw size={15} /></button><button type="button" onClick={inspectFocused}>{en ? focused.shelf === "video" ? "PLAY VIDEO" : "VIEW CASE" : focused.shelf === "video" ? "查看视频" : "查看案例"}<ArrowUpRight size={14} /></button></div>}
        {hover && <button type="button" className="catalog-hover-pill" data-focused={focused?.id === hover.item.id} style={{ left: hover.x, top: hover.y }}
          onClick={() => focused?.id === hover.item.id ? inspectFocused() : corridor.current?.focusItem(hover.item.id)} tabIndex={-1}>
          {en ? hover.item.shelf === "video" ? "PLAY VIDEO →" : "VIEW CASE →" : hover.item.shelf === "video" ? "查看视频 →" : "查看案例 →"}
        </button>}
        {!ready && <div className="catalog-loading" role="status"><span className="catalog-loading-ring" />{en ? "ENTERING THE ARCHIVE" : "正在进入设计档案馆"}</div>}
        <div className="catalog-keyboard-index" aria-label={en ? "Focus a work with the keyboard" : "通过键盘聚焦作品"}>
          {shelf.items.map(work => <button key={work.id} onClick={() => corridor.current?.focusItem(work.id)}>{work.code} / {localized(work.title, language)}</button>)}
        </div>
      </div>}

      {route.mode === "list" && <CatalogList language={language} onSelect={openFromElement} />}
      {route.mode === "detail" && item && <CatalogDetail item={item} language={language} mediaRef={mediaRef} entering={entering} onSelect={openFromElement} onBack={closeCase} onViewInRoom={showGallery} />}
      {route.mode !== "detail" && <div className="catalog-view-switch" role="group" aria-label={en ? "Display mode" : "展示方式"}>
        <button type="button" aria-pressed={route.mode === "gallery"} disabled={failed} onClick={showGallery}><LayoutGrid size={12} />{en ? "GALLERY" : "画廊"}</button>
        <button type="button" aria-pressed={route.mode === "list"} onClick={() => navigate({ mode: "list" })}><List size={13} />{en ? "LIST" : "列表"}</button>
      </div>}
      {failed && <p className="catalog-fallback" role="status">{en ? "Your device is using the accessible list view." : "当前设备已切换为列表浏览。"}</p>}
      {embedded && <a className="catalog-open-full" href={assetUrl("projects.html")}>{en ? "FULL GALLERY" : "完整画廊"}<ArrowUpRight size={14} /></a>}
      <span className="catalog-announcement sr-only" aria-live="polite">{galleryActive ? `${localized(shelf.title, language)} · ${focused ? localized(focused.title, language) : en ? "Walking" : "漫游中"}` : ""}</span>
    </div>
  );
}
