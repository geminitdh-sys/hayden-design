'use client';

import { useEffect, useState, type RefObject } from 'react';

export function useInViewport(target: RefObject<Element | null>) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = target.current;
    if (!element) return;

    let intersects = !('IntersectionObserver' in window);
    const update = () => setVisible(intersects && !document.hidden);
    const observer = intersects ? null : new IntersectionObserver(([entry]) => {
      intersects = entry.isIntersecting;
      update();
    });
    observer?.observe(element);
    document.addEventListener('visibilitychange', update);
    update();
    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, [target]);

  return visible;
}
