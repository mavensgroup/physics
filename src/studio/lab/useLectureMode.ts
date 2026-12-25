import { useCallback, useEffect, useState } from "react";

/**
 * Lecture view hides the site navigation and enlarges type for a projector.
 * It also asks for full screen, but works without it (for example on iPhone).
 */
export function useLectureMode(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(false);

  useEffect(() => {
    if (!on) return;
    const root = document.documentElement;
    root.dataset.lecture = "";
    const onFullscreen = () => {
      if (!document.fullscreenElement) setOn(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOn(false);
    };
    document.addEventListener("fullscreenchange", onFullscreen);
    window.addEventListener("keydown", onKey);
    return () => {
      delete root.dataset.lecture;
      document.removeEventListener("fullscreenchange", onFullscreen);
      window.removeEventListener("keydown", onKey);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    };
  }, [on]);

  const set = useCallback((next: boolean) => {
    setOn(next);
    if (next) void document.documentElement.requestFullscreen?.().catch(() => {});
  }, []);

  return [on, set];
}
