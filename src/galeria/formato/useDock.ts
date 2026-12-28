import { useEffect, useState, type RefObject } from "react";

/**
 * In one column the video is left behind as the page goes on. While the page is
 * at something that acts on it (`data-dock`: your own texts, the script, the
 * timeline) it waits at the top of the window, small, so its answer is seen.
 * In two columns it is always in sight and there is nothing to dock.
 */
export const useDock = (screen: RefObject<HTMLElement | null>, enabled: boolean): boolean => {
  const [docked, setDocked] = useState(false);

  useEffect(() => {
    const box = screen.current;
    if (!enabled || !box) return;
    const column = window.matchMedia("(max-width: 63.99rem)");
    const near = new Set<Element>();
    let inSight = true;
    const update = () => setDocked(column.matches && !inSight && near.size > 0);

    const video = new IntersectionObserver(
      ([entry]) => {
        inSight = entry.intersectionRatio > 0.4;
        update();
      },
      { threshold: 0.4 },
    );
    // Near: some of it is in the lower half of the window, under the docked video.
    const parts = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) near.add(target);
          else near.delete(target);
        }
        update();
      },
      { rootMargin: "-50% 0px -15% 0px" },
    );
    video.observe(box);
    for (const part of document.querySelectorAll("[data-dock]")) parts.observe(part);
    column.addEventListener("change", update);
    return () => {
      video.disconnect();
      parts.disconnect();
      column.removeEventListener("change", update);
      setDocked(false);
    };
  }, [screen, enabled]);

  return docked;
};
