import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, MoveHorizontal } from "lucide-react";
import { useReducedMotion } from "motion/react";
import type { ShowcaseProject } from "../types/project";
import "./spatial-gallery.css";

interface SpatialGalleryProps {
  projects: ShowcaseProject[];
  en: boolean;
  renderCard: (project: ShowcaseProject, index: number, active: boolean) => ReactNode;
}

interface GalleryControls {
  move: (direction: number) => void;
}

/** A finite, focusable curved rail. No animation frame runs while the rail is at rest. */
export default function SpatialGallery({ projects, en, renderCard }: SpatialGalleryProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLUListElement>(null);
  const controls = useRef<GalleryControls | null>(null);
  const suppressClick = useRef(false);
  const reduced = !!useReducedMotion();
  const [active, setActive] = useState(Math.min(1, Math.max(0, projects.length - 1)));
  const instructionsId = useId();
  const signature = projects.map(project => project.slug).join("|");

  useEffect(() => {
    const stage = viewport.current;
    const list = rail.current;
    if (!stage || !list) return;
    const cards = Array.from(list.children) as HTMLLIElement[];
    const count = cards.length;
    const mobileQuery = window.matchMedia("(max-width: 900px)");
    let mobile = mobileQuery.matches;
    let current = Math.min(1, Math.max(0, count - 1));
    let target = current;
    let announced = -1;
    let frame = 0;
    let lastFrame = 0;
    let visible = false;
    let drag: { id: number; startX: number; startY: number; start: number; lastX: number; time: number; velocity: number; moved: boolean } | null = null;
    let clickReset: ReturnType<typeof setTimeout> | undefined;
    let cardWidth = cards[0]?.offsetWidth || 330;
    const clamp = (value: number) => Math.max(0, Math.min(Math.max(0, count - 1), value));

    const updateActive = (index: number) => {
      const bounded = clamp(index);
      if (announced === bounded) return;
      announced = bounded;
      setActive(bounded);
    };

    const paint = () => {
      if (mobile) return;
      const radius = cardWidth * 2.15;
      cards.forEach((card, index) => {
        const distance = index - current;
        const absolute = Math.abs(distance);
        const angle = Math.max(-1.4, Math.min(1.4, distance * .52));
        const hidden = absolute > 2.22;
        card.style.setProperty("--vault-x", `${Math.sin(angle) * radius}px`);
        card.style.setProperty("--vault-z", `${(Math.cos(angle) - 1) * radius}px`);
        card.style.setProperty("--vault-angle", `${-angle * 180 / Math.PI}deg`);
        card.style.setProperty("--vault-opacity", `${absolute <= 1.55 ? 1 : Math.max(0, (2.22 - absolute) / .67)}`);
        card.style.visibility = hidden ? "hidden" : "visible";
        card.inert = hidden;
        card.setAttribute("aria-hidden", String(hidden));
        card.dataset.center = String(Math.round(current) === index);
      });
      updateActive(Math.round(current));
    };

    const stop = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = 0;
    };

    const tick = (time: number) => {
      frame = 0;
      if (mobile || !visible || document.hidden) return;
      const dt = lastFrame ? Math.min(40, time - lastFrame) : 16.67;
      lastFrame = time;
      current += (target - current) * (1 - Math.exp(-dt / 100));
      if (Math.abs(target - current) < .001) current = target;
      paint();
      if (current !== target) frame = requestAnimationFrame(tick);
      else lastFrame = 0;
    };

    const animate = () => {
      if (reduced || !visible || document.hidden) {
        stop();
        current = target;
        paint();
      } else if (!frame) frame = requestAnimationFrame(tick);
    };

    const select = (index: number) => {
      if (!count) return;
      target = clamp(index);
      if (mobile) {
        const card = cards[Math.round(target)];
        list.scrollTo({ left: card.offsetLeft - list.offsetLeft - (list.clientWidth - card.clientWidth) / 2, behavior: reduced ? "instant" : "smooth" });
        updateActive(Math.round(target));
      } else animate();
    };

    controls.current = { move: direction => select(Math.round(target) + direction) };

    const pointerDown = (event: PointerEvent) => {
      if (mobile || !event.isPrimary || event.button !== 0 || count < 2) return;
      suppressClick.current = false;
      clearTimeout(clickReset);
      drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, start: target, lastX: event.clientX, time: event.timeStamp, velocity: 0, moved: false };
    };

    const pointerMove = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (!drag.moved) {
        if (Math.abs(dx) < 7) return;
        if (Math.abs(dy) > Math.abs(dx) * 1.3) { drag = null; return; }
        drag.moved = true;
        suppressClick.current = true;
        stage.setPointerCapture(event.pointerId);
        stage.dataset.dragging = "true";
      }
      if (event.cancelable) event.preventDefault();
      const elapsed = Math.max(8, event.timeStamp - drag.time);
      const velocity = -(event.clientX - drag.lastX) / (cardWidth + 20) / elapsed;
      drag.velocity = drag.velocity * .55 + velocity * .45;
      drag.lastX = event.clientX;
      drag.time = event.timeStamp;
      target = clamp(drag.start - dx / (cardWidth + 20));
      animate();
    };

    const pointerEnd = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return;
      const released = drag;
      drag = null;
      delete stage.dataset.dragging;
      if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
      if (released.moved) {
        const velocity = event.timeStamp - released.time > 120 || event.type === "pointercancel" ? 0 : released.velocity;
        select(Math.round(target + Math.max(-1.8, Math.min(1.8, velocity * 180))));
        // Pointer-up produces a synthetic click. A new pointer-down clears this immediately.
        clickReset = setTimeout(() => { suppressClick.current = false; }, 350);
      }
    };

    const wheel = (event: WheelEvent) => {
      if (mobile || !event.shiftKey || count < 2) return;
      event.preventDefault();
      const amount = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientWidth : 1;
      target = clamp(target + amount * unit / 520);
      animate();
    };

    const keyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        // Keep keyboard focus on a stable surface while a card moves out of view.
        stage.focus({ preventScroll: true });
        select(Math.round(target) + (event.key === "ArrowRight" ? 1 : -1));
      } else if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        stage.focus({ preventScroll: true });
        select(event.key === "Home" ? 0 : count - 1);
      }
    };

    const dragStart = (event: DragEvent) => event.preventDefault();

    const focusIn = (event: FocusEvent) => {
      // A pointer click should inspect the card without moving it out from under the cursor.
      if (drag) return;
      const card = (event.target as HTMLElement).closest<HTMLLIElement>(".spatial-vault__item");
      if (card) select(Number(card.dataset.index));
    };

    const mobileScroll = () => {
      if (!mobile || !cards.length) return;
      const middle = list.scrollLeft + list.clientWidth / 2;
      let nearest = 0;
      let nearestDistance = Infinity;
      cards.forEach((card, index) => {
        const distance = Math.abs(card.offsetLeft - list.offsetLeft + card.clientWidth / 2 - middle);
        if (distance < nearestDistance) { nearest = index; nearestDistance = distance; }
      });
      target = nearest;
      current = nearest;
      updateActive(nearest);
    };

    const measure = () => {
      cardWidth = cards[0]?.offsetWidth || 330;
      paint();
    };

    const modeChange = () => {
      stop();
      mobile = mobileQuery.matches;
      cards.forEach(card => {
        card.inert = false;
        card.removeAttribute("aria-hidden");
        card.style.visibility = "";
      });
      measure();
      if (mobile) {
        list.scrollLeft = 0;
        current = target = 0;
        updateActive(0);
      } else {
        list.scrollLeft = 0;
        current = target;
        paint();
      }
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) stop();
      else if (target !== current) animate();
    }, { threshold: .02 });
    const resize = new ResizeObserver(measure);
    const visibility = () => {
      if (document.hidden) stop();
      else if (visible && target !== current) animate();
    };
    observer.observe(stage);
    resize.observe(stage);
    stage.addEventListener("pointerdown", pointerDown);
    stage.addEventListener("pointermove", pointerMove);
    stage.addEventListener("pointerup", pointerEnd);
    stage.addEventListener("pointercancel", pointerEnd);
    stage.addEventListener("lostpointercapture", pointerEnd);
    stage.addEventListener("wheel", wheel, { passive: false });
    stage.addEventListener("keydown", keyDown);
    stage.addEventListener("focusin", focusIn);
    stage.addEventListener("dragstart", dragStart);
    list.addEventListener("scroll", mobileScroll, { passive: true });
    mobileQuery.addEventListener("change", modeChange);
    document.addEventListener("visibilitychange", visibility);
    modeChange();

    return () => {
      stop();
      clearTimeout(clickReset);
      suppressClick.current = false;
      controls.current = null;
      observer.disconnect();
      resize.disconnect();
      stage.removeEventListener("pointerdown", pointerDown);
      stage.removeEventListener("pointermove", pointerMove);
      stage.removeEventListener("pointerup", pointerEnd);
      stage.removeEventListener("pointercancel", pointerEnd);
      stage.removeEventListener("lostpointercapture", pointerEnd);
      stage.removeEventListener("wheel", wheel);
      stage.removeEventListener("keydown", keyDown);
      stage.removeEventListener("focusin", focusIn);
      stage.removeEventListener("dragstart", dragStart);
      list.removeEventListener("scroll", mobileScroll);
      mobileQuery.removeEventListener("change", modeChange);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [signature, reduced]);

  return (
    <div className="spatial-vault" data-reduced={reduced}>
      <div className="spatial-vault__coordinates" aria-hidden="true"><span>+ X / Y / Z</span><span>{en ? "SPATIAL INDEX" : "空间作品索引"} · {String(projects.length).padStart(2, "0")}</span></div>
      <div
        ref={viewport}
        className="spatial-vault__stage"
        role="region"
        aria-label={en ? "Spatial project gallery" : "三维作品画廊"}
        aria-describedby={instructionsId}
        tabIndex={0}
        onClickCapture={event => {
          if (suppressClick.current && event.detail !== 0) { event.preventDefault(); event.stopPropagation(); }
        }}
      >
        <div className="spatial-vault__floor" aria-hidden="true" />
        <ul ref={rail} className="spatial-vault__rail" aria-label={en ? "Projects" : "作品"}>
          {projects.map((project, index) => (
            <li key={project.slug} data-index={index} className="spatial-vault__item">
              <div className="spatial-vault__card-plane">{renderCard(project, index, Math.abs(index - active) <= 2)}</div>
            </li>
          ))}
        </ul>
      </div>
      <div className="spatial-vault__navigation">
        <p id={instructionsId} className="spatial-vault__instructions"><MoveHorizontal size={14} aria-hidden="true" /><span className="spatial-vault__desktop-hint">{en ? "DRAG OR CLICK ARROWS TO EXPLORE · CLICK TO INSPECT" : "拖拽 / SHIFT + 滚轮 / 箭头漫游 · 点击查看"}</span><span className="spatial-vault__mobile-hint">{en ? "SWIPE TO EXPLORE · TAP TO INSPECT" : "左右滑动浏览 · 轻触查看"}</span></p>
        <div className="spatial-vault__controls">
          <button type="button" onClick={() => controls.current?.move(-1)} disabled={active <= 0} aria-label={en ? "Previous project" : "上一个作品"}><ArrowLeft size={17} /></button>
          <span className="spatial-vault__counter" aria-live="polite" aria-atomic="true">{String(projects.length ? Math.min(active + 1, projects.length) : 0).padStart(2, "0")} <i>/</i> {String(projects.length).padStart(2, "0")}</span>
          <button type="button" onClick={() => controls.current?.move(1)} disabled={active >= projects.length - 1} aria-label={en ? "Next project" : "下一个作品"}><ArrowRight size={17} /></button>
        </div>
      </div>
    </div>
  );
}
