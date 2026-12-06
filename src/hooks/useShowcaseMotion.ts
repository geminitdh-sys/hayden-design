import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";

/** Keep decorative project animations idle off screen and when the tab is hidden. */
export function useShowcaseMotion<T extends HTMLElement>() {
  const host = useRef<T>(null);
  const reduced = !!useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [foreground, setForeground] = useState(false);

  useEffect(() => {
    const updateVisibility = () => setForeground(!document.hidden);
    updateVisibility();
    document.addEventListener("visibilitychange", updateVisibility);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.02 });
    if (host.current) observer.observe(host.current);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, []);

  return {
    host,
    running: visible && foreground && !paused && !reduced,
    paused,
    reduced,
    togglePaused: () => setPaused(value => !value),
  };
}
