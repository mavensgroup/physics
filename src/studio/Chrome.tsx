import { useEffect, useRef, useState } from "react";
import { useAppearance } from "../theme/ThemeProvider";
import type { CourseManifest } from "./types";

function BrandMark() {
  return (
    <svg className="st-brand-mark" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <ellipse
        cx="12"
        cy="12"
        rx="9.5"
        ry="5.4"
        transform="rotate(-24 12 12)"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <circle cx="8.4" cy="13.6" r="1.8" fill="var(--accent)" />
      <circle cx="17.8" cy="8.7" r="1.4" fill="currentColor" />
    </svg>
  );
}

/** Global site bar: home, course selector, and appearance toggle only. */
export function GlobalBar({
  courses,
  currentCourse,
}: {
  courses: ReadonlyArray<CourseManifest>;
  currentCourse?: CourseManifest;
}) {
  const { appearance, toggleAppearance } = useAppearance();
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header className="st-global-bar">
      <div className="st-bar-inner">
        <div className="st-global-left" ref={navRef}>
          <a href="#/" className="st-brand" aria-label="Teaching Hub Home">
            <BrandMark />
            <span>Teaching Hub</span>
          </a>

          <div className="st-menu-wrap">
            <button
              type="button"
              className="st-menu-trigger"
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              <span>{currentCourse ? currentCourse.title : "Courses"}</span>
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                <path d="M2 3.5L5 6.5L8 3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
            </button>

            {open && (
              <nav className="st-menu-popover" aria-label="Courses">
                <a href="#/" className="st-menu-item" onClick={() => setOpen(false)}>
                  <span>All Courses</span>
                  <small>Home</small>
                </a>
                <div className="st-menu-group-label">Subjects</div>
                {courses.map((c) => (
                  <a
                    key={c.id}
                    href={`#/course/${c.id}`}
                    className="st-menu-item"
                    aria-current={c.id === currentCourse?.id ? "page" : undefined}
                    onClick={() => setOpen(false)}
                  >
                    <span>{c.title}</span>
                    <small>{c.code}</small>
                  </a>
                ))}
              </nav>
            )}
          </div>
        </div>

        <button
          type="button"
          className="st-icon-btn"
          onClick={toggleAppearance}
          aria-label={`Switch to ${appearance === "light" ? "dark" : "light"} appearance`}
          title={`Appearance: ${appearance}`}
        >
          {appearance === "light" ? (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="4.2" />
              <path d="M12 2v2.2M12 19.8V22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2 12h2.2M19.8 12H22M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" />
            </svg>
          )}
        </button>
      </div>
    </header>
  );
}

export type StudioTab = "workbench" | "audit" | "notes" | "log";

export function LocalLabBar({
  courseId,
  courseTitle,
  kind,
  unit,
  title,
  tab,
  onTab,
  logCount,
}: {
  courseId: string;
  courseTitle: string;
  kind: "demo" | "exercise";
  unit: string;
  title: string;
  tab: StudioTab;
  onTab: (next: StudioTab) => void;
  logCount: number;
}) {
  const tabs: Array<[StudioTab, string]> =
    kind === "demo"
      ? [
          ["workbench", "Interactive Explanation"],
          ["audit", "Quick Concept Check"],
          ["notes", "Theory & Equations"],
        ]
      : [
          ["workbench", "Workbench"],
          ["audit", "Prediction & Audit"],
          ["notes", "Theory & Equations"],
          ["log", logCount > 0 ? `Verification Log (${logCount})` : "Verification Log"],
        ];

  return (
    <div className="st-local-bar">
      <div className="st-bar-inner">
        <div className="st-local-title">
          <a href={`#/course/${courseId}`} className="st-back-link" title={`Back to ${courseTitle}`}>
            ← {courseTitle}
          </a>
          <span className="st-unit-pill">{unit.split("·")[0]?.trim()}</span>
          <h1>{title}</h1>
        </div>
        <div className="st-tabs" role="tablist" aria-label={title}>
          {tabs.map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => onTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
