import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";

/** A pointer-only light field, clipped below the existing Hero. */
export default function AmbientCursorSpotlight() {
  const lightRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const light = lightRef.current;
    if (!light || reducedMotion) return;

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const home = document.getElementById("home");
    let stopListening: (() => void) | undefined;

    const startListening = () => {
      let frame = 0;
      let x = 0;
      let y = 0;
      let pointerInside = false;
      let geometryDirty = true;
      let pointerDirty = false;
      let heroBottom = window.innerHeight;

      const paint = () => {
        frame = 0;
        if (geometryDirty) {
          heroBottom = Math.max(0, Math.min(window.innerHeight, home?.getBoundingClientRect().bottom ?? 0));
          light.style.setProperty("--spotlight-top", `${heroBottom}px`);
          geometryDirty = false;
        }
        if (pointerDirty) {
          light.style.setProperty("--mouse-x", `${x}px`);
          light.style.setProperty("--mouse-y", `${y}px`);
          pointerDirty = false;
        }
        light.dataset.active = String(pointerInside && y >= heroBottom && y < window.innerHeight && x >= 0 && x < window.innerWidth);
      };
      const schedule = () => {
        if (!frame) frame = requestAnimationFrame(paint);
      };
      const onPointerMove = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        x = event.clientX;
        y = event.clientY;
        pointerInside = true;
        pointerDirty = true;
        schedule();
      };
      const leave = () => {
        pointerInside = false;
        light.dataset.active = "false";
      };
      const onPointerOut = (event: PointerEvent) => {
        if (!event.relatedTarget) leave();
      };
      const onGeometryChange = () => {
        geometryDirty = true;
        schedule();
      };

      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener("pointerout", onPointerOut, { passive: true });
      window.addEventListener("blur", leave);
      window.addEventListener("scroll", onGeometryChange, { passive: true });
      window.addEventListener("resize", onGeometryChange);
      const resizeObserver = new ResizeObserver(onGeometryChange);
      if (home) resizeObserver.observe(home);
      schedule();

      return () => {
        cancelAnimationFrame(frame);
        resizeObserver.disconnect();
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerout", onPointerOut);
        window.removeEventListener("blur", leave);
        window.removeEventListener("scroll", onGeometryChange);
        window.removeEventListener("resize", onGeometryChange);
        leave();
      };
    };

    const syncActivity = () => {
      const enabled = finePointer.matches && !document.hidden;
      if (enabled && !stopListening) stopListening = startListening();
      if (!enabled && stopListening) {
        stopListening();
        stopListening = undefined;
      }
    };
    finePointer.addEventListener("change", syncActivity);
    document.addEventListener("visibilitychange", syncActivity);
    syncActivity();

    return () => {
      stopListening?.();
      finePointer.removeEventListener("change", syncActivity);
      document.removeEventListener("visibilitychange", syncActivity);
    };
  }, [reducedMotion]);

  return <div ref={lightRef} className="lab-ambient-cursor" data-active="false" aria-hidden="true" />;
}
