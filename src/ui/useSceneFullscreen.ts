import { useEffect, useRef, useState } from 'react';

// Native fullscreen where available. Embedded browsers may only permit
// expanding to the bounds of the current tab.
export function useSceneFullscreen(available: boolean) {
  const container = useRef<HTMLElement>(null);
  const [expanded, setExpanded] = useState(false);
  const close = () => {
    if (document.fullscreenElement === container.current && document.fullscreenElement)
      void document.exitFullscreen().catch(() => {});
    setExpanded(false);
  };
  useEffect(() => {
    const changed = () => setExpanded(document.fullscreenElement === container.current);
    document.addEventListener('fullscreenchange', changed);
    return () => document.removeEventListener('fullscreenchange', changed);
  }, []);
  useEffect(() => {
    if (!available && expanded) close();
  }, [available, expanded]);
  useEffect(() => {
    if (!expanded) return;
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    const prior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const siblings = document.querySelectorAll<HTMLElement>(
      '.topbar,.information-panel,.app-shell > footer',
    );
    const changed = [...siblings].filter((el) => !el.inert);
    changed.forEach((el) => {
      el.inert = true;
    });
    window.addEventListener('keydown', escape);
    return () => {
      changed.forEach((el) => {
        el.inert = false;
      });
      window.removeEventListener('keydown', escape);
      document.body.style.overflow = prior;
    };
  }, [expanded]);
  const toggle = async () => {
    if (expanded) {
      close();
      return;
    }
    const section = container.current;
    if (!section || !available) return;
    if (document.fullscreenEnabled && section.requestFullscreen) {
      try {
        await section.requestFullscreen();
        return;
      } catch {
        /* use tab bounds */
      }
    }
    setExpanded(true);
  };
  return { container, expanded, toggle, close };
}
