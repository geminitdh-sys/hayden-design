import { useEffect, useRef, useState } from "react";

const SECTION_IDS = ["home", "research", "projects", "capabilities", "method", "about", "contact"] as const;

/** Local, page-session counters. No storage, network requests, or pointer sampling. */
export function useSessionTelemetry() {
  const host = useRef<HTMLElement>(null);
  const [seconds, setSeconds] = useState(0);
  const [explored, setExplored] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    let accumulated = 0;
    let activeSince: number | null = document.hidden ? null : performance.now();
    let footerVisible = false;
    let ticker: ReturnType<typeof setInterval> | undefined;
    const visited = new Set<string>();
    const visibleSections = new Set<string>();

    const sampleTime = () => {
      const activeDuration = activeSince === null ? 0 : performance.now() - activeSince;
      setSeconds(Math.floor((accumulated + activeDuration) / 1000));
    };
    const collectSections = () => {
      if (document.hidden) return;
      visibleSections.forEach(id => visited.add(id));
      setExplored(visited.size);
    };
    const syncTicker = () => {
      clearInterval(ticker);
      ticker = undefined;
      const active = footerVisible && !document.hidden;
      setRunning(active);
      if (!active) return;
      sampleTime();
      ticker = setInterval(sampleTime, 1000);
    };
    const handleVisibility = () => {
      const now = performance.now();
      if (document.hidden && activeSince !== null) {
        accumulated += now - activeSince;
        activeSince = null;
      } else if (!document.hidden && activeSince === null) {
        activeSince = now;
      }
      collectSections();
      syncTicker();
    };

    // Exclude the fixed navigation and screen edges. Pixel margins remain valid
    // on ultrawide displays (IO percentage margins are based on viewport width).
    const sectionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) visibleSections.add(entry.target.id);
        else visibleSections.delete(entry.target.id);
      });
      collectSections();
    }, { rootMargin: "-96px 0px -64px 0px", threshold: 0 });
    SECTION_IDS.forEach(id => {
      const section = document.getElementById(id);
      if (section) sectionObserver.observe(section);
    });

    const footerObserver = new IntersectionObserver(([entry]) => {
      footerVisible = entry.isIntersecting;
      syncTicker();
    }, { threshold: .02 });
    if (host.current) footerObserver.observe(host.current);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(ticker);
      sectionObserver.disconnect();
      footerObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  return { host, seconds, explored, total: SECTION_IDS.length, running };
}

export function formatSessionTime(seconds: number) {
  const wholeSeconds = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(wholeSeconds / 3600);
  const minutes = Math.floor(wholeSeconds / 60) % 60;
  const remainder = wholeSeconds % 60;
  return [hours, minutes, remainder].map(value => String(value).padStart(2, "0")).join(":");
}
