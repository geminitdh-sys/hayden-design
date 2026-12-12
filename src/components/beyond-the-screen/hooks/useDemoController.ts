'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useInViewport } from './useInViewport';

const RESUME_DELAY = 5000;

export function useDemoController(defaultAutoPlay: boolean) {
  const rootRef = useRef<HTMLDivElement>(null);
  const visible = useInViewport(rootRef);
  const enabled = useRef(defaultAutoPlay);
  const automatic = useRef(defaultAutoPlay);
  const [playing, setPlaying] = useState(defaultAutoPlay);
  const [resetVersion, setResetVersion] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  const held = useRef(new Set<number>());

  const setAutomatic = useCallback((value: boolean) => {
    automatic.current = value;
    setPlaying(value);
  }, []);

  const interact = useCallback(() => {
    window.clearTimeout(timer.current);
    if (automatic.current) setAutomatic(false);
    if (enabled.current && !held.current.size) {
      timer.current = window.setTimeout(() => setAutomatic(true), RESUME_DELAY);
    }
  }, [setAutomatic]);

  useEffect(() => {
    const pointers = held.current;
    const release = (event: PointerEvent) => {
      if (pointers.delete(event.pointerId)) interact();
    };
    const releaseAll = () => {
      if (!pointers.size) return;
      pointers.clear();
      interact();
    };
    window.addEventListener('pointerup', release, true);
    window.addEventListener('pointercancel', release, true);
    window.addEventListener('blur', releaseAll);
    return () => {
      window.removeEventListener('pointerup', release, true);
      window.removeEventListener('pointercancel', release, true);
      window.removeEventListener('blur', releaseAll);
      window.clearTimeout(timer.current);
      pointers.clear();
    };
  }, [interact]);

  function press(pointerId: number) {
    held.current.add(pointerId);
    interact();
  }

  function toggle() {
    window.clearTimeout(timer.current);
    enabled.current = !automatic.current;
    setAutomatic(enabled.current);
  }

  function reset() {
    window.clearTimeout(timer.current);
    setAutomatic(enabled.current);
    setResetVersion(version => version + 1);
  }

  return { rootRef, visible, automatic, playing, resetVersion, press, interact, toggle, reset };
}

export type DemoController = ReturnType<typeof useDemoController>;

/** Advance simulation time only while visible. Keep the clock independent of React renders. */
export function useDemoLoop(
  { visible, automatic }: DemoController,
  onFrame: (dt: number, auto: boolean) => void,
) {
  const callback = useRef(onFrame);
  useEffect(() => { callback.current = onFrame; }, [onFrame]);

  useEffect(() => {
    if (!visible) return;
    let previous: number | undefined;
    let id: number;
    const frame = (now: number) => {
      const dt = previous === undefined ? 0 : Math.min(0.05, (now - previous) / 1000);
      previous = now;
      callback.current(dt, automatic.current);
      id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [visible, automatic]);
}
