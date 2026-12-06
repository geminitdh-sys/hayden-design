import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import { useLanguage } from "../context/LanguageContext";

const chapters = ["home", "research", "projects", "capabilities", "method", "about", "contact"] as const;

/** Local page state only: no eye tracking, persistence, or network telemetry. */
export default function TelemetryHud() {
  const { language } = useLanguage();
  const reducedMotion = useReducedMotion();
  const scrollRef = useRef<HTMLSpanElement>(null);
  const pointerRef = useRef<HTMLSpanElement>(null);
  const chapterRef = useRef<HTMLSpanElement>(null);
  const copy = language === "en"
    ? { label: "Page telemetry: scroll, pointer and section", scroll: "SCROLL", pointer: "POINTER", chapter: "SECTION" }
    : { label: "页面遥测：滚动、指针与章节", scroll: "滚动", pointer: "指针", chapter: "章节" };

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1280px) and (hover: hover) and (pointer: fine)");
    let stopListening: (() => void) | undefined;

    const startListening = () => {
      let frame = 0;
      let geometryDirty = true;
      let pointerDirty = false;
      let pointerInside = false;
      let x = 0;
      let y = 0;
      const sections = chapters.map(id => ({ id, element: document.getElementById(id) }));
      const setText = (element: HTMLElement | null, value: string) => {
        if (element && element.textContent !== value) element.textContent = value;
      };
      const percent = (value: number) => `${Math.round(Math.max(0, Math.min(100, value))).toString().padStart(3, "0")}%`;

      const update = () => {
        frame = 0;
        if (geometryDirty) {
          const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
          setText(scrollRef.current, percent(maxScroll ? window.scrollY / maxScroll * 100 : 0));
          const readingLine = Math.min(window.innerHeight * 0.3, 240);
          let current: typeof chapters[number] = "home";
          for (const section of sections) {
            if (section.element && section.element.getBoundingClientRect().top <= readingLine) current = section.id;
          }
          setText(chapterRef.current, `#${current}`);
          geometryDirty = false;
        }
        if (pointerDirty) {
          setText(pointerRef.current, pointerInside
            ? `X ${percent(x / Math.max(1, window.innerWidth) * 100)} · Y ${percent(y / Math.max(1, window.innerHeight) * 100)}`
            : "X — · Y —");
          pointerDirty = false;
        }
      };
      const schedule = () => {
        if (!frame) frame = requestAnimationFrame(update);
      };
      const onPointerMove = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        x = event.clientX;
        y = event.clientY;
        pointerInside = true;
        pointerDirty = true;
        schedule();
      };
      const onGeometryChange = () => {
        geometryDirty = true;
        pointerDirty = true;
        schedule();
      };
      const leave = () => {
        pointerInside = false;
        pointerDirty = true;
        schedule();
      };
      const onPointerOut = (event: PointerEvent) => {
        if (!event.relatedTarget) leave();
      };

      window.addEventListener("scroll", onGeometryChange, { passive: true });
      window.addEventListener("resize", onGeometryChange);
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener("pointerout", onPointerOut, { passive: true });
      window.addEventListener("blur", leave);
      const resizeObserver = new ResizeObserver(onGeometryChange);
      resizeObserver.observe(document.documentElement);
      const homePage = document.getElementById("sentinel-landing-wrapper");
      if (homePage) resizeObserver.observe(homePage);
      schedule();

      return () => {
        cancelAnimationFrame(frame);
        resizeObserver.disconnect();
        window.removeEventListener("scroll", onGeometryChange);
        window.removeEventListener("resize", onGeometryChange);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerout", onPointerOut);
        window.removeEventListener("blur", leave);
        setText(pointerRef.current, "X — · Y —");
      };
    };

    const syncActivity = () => {
      const enabled = desktop.matches && !document.hidden;
      if (enabled && !stopListening) stopListening = startListening();
      if (!enabled && stopListening) {
        stopListening();
        stopListening = undefined;
      }
    };
    desktop.addEventListener("change", syncActivity);
    document.addEventListener("visibilitychange", syncActivity);
    syncActivity();

    return () => {
      stopListening?.();
      desktop.removeEventListener("change", syncActivity);
      document.removeEventListener("visibilitychange", syncActivity);
    };
  }, [language]);

  return (
    <aside className="lab-telemetry" aria-label={copy.label} aria-live="off" data-reduced-motion={!!reducedMotion}>
      <dl className="lab-telemetry-readouts">
        <div className="lab-telemetry-row">
          <dt className="lab-telemetry-label">{copy.scroll}</dt>
          <dd><span ref={scrollRef} className="lab-telemetry-value">000%</span></dd>
        </div>
        <div className="lab-telemetry-row">
          <dt className="lab-telemetry-label">{copy.pointer}</dt>
          <dd><span ref={pointerRef} className="lab-telemetry-value">X — · Y —</span></dd>
        </div>
        <div className="lab-telemetry-row">
          <dt className="lab-telemetry-label">{copy.chapter}</dt>
          <dd><span ref={chapterRef} className="lab-telemetry-value">#home</span></dd>
        </div>
      </dl>
    </aside>
  );
}
