import { useEffect, useRef, useState } from "react";
import { courseHref, homeHref } from "../routing";
import { useAppearance } from "../theme/ThemeProvider";
import type { CourseManifest } from "./types";
import { Typeset } from "./Typeset";
import { IconButton } from "./ui/Button";

function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <ellipse cx="12" cy="12" rx="9.5" ry="5.4" transform="rotate(-24 12 12)" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="8.4" cy="13.6" r="1.8" fill="var(--accent)" />
      <circle cx="17.8" cy="8.7" r="1.4" fill="currentColor" />
    </svg>
  );
}

function CourseSwitcher({ courses, current }: { courses: ReadonlyArray<CourseManifest>; current?: CourseManifest }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      wrapRef.current?.querySelector("button")?.focus();
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("focusin", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("focusin", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="menu-wrap" ref={wrapRef}>
      <IconButton icon="chevronDown" label="Switch course" aria-expanded={open} onClick={() => setOpen(!open)} />
      {open && (
        <nav className="menu" aria-label="Courses">
          {courses.map((c) => (
            <a
              key={c.id}
              href={courseHref(c.id)}
              className="menu-item"
              aria-current={c.id === current?.id ? "true" : undefined}
              onClick={() => setOpen(false)}
            >
              {c.title}
              <small>{c.code}</small>
            </a>
          ))}
        </nav>
      )}
    </div>
  );
}

export function GlobalBar({
  courses,
  currentCourse,
  wide,
}: {
  courses: ReadonlyArray<CourseManifest>;
  currentCourse?: CourseManifest;
  wide?: boolean;
}) {
  const { appearance, toggleAppearance } = useAppearance();
  return (
    <header className="global-bar">
      <div className={wide ? "bar-inner bar-wide" : "bar-inner"}>
        <a href={homeHref} className="brand" data-compact={currentCourse ? "" : undefined} aria-label="Teaching Hub home">
          <BrandMark />
          <span>Teaching Hub</span>
        </a>
        {currentCourse && (
          <>
            <span className="crumb-divider" aria-hidden="true">/</span>
            <a href={courseHref(currentCourse.id)} className="crumb">{currentCourse.title}</a>
            {courses.length > 1 && <CourseSwitcher courses={courses} current={currentCourse} />}
          </>
        )}
        <span className="bar-spacer" />
        <IconButton
          icon={appearance === "light" ? "moon" : "sun"}
          label={appearance === "light" ? "Use dark appearance" : "Use light appearance"}
          onClick={toggleAppearance}
        />
      </div>
    </header>
  );
}

const PAGE_TITLE_ID = "page-title";

/** True once the page's main heading has scrolled up behind the tab bar. */
function useTitleHidden(): boolean {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const heading = document.getElementById(PAGE_TITLE_ID);
    if (!heading) return;
    const observer = new IntersectionObserver(
      ([entry]) => entry && setHidden(!entry.isIntersecting && entry.boundingClientRect.top < 48),
      { rootMargin: "-48px 0px 0px 0px" },
    );
    observer.observe(heading);
    return () => observer.disconnect();
  }, []);
  return hidden;
}

/**
 * Tabs are links, so every tab has its own address and the Back button works.
 * The bar stays in view, and takes over the page title when the heading scrolls away.
 */
export function TabBar({
  title,
  tabs,
  current,
  hrefFor,
  wide,
}: {
  title: string;
  tabs: ReadonlyArray<{ id: string; label: string; count?: number }>;
  current: string;
  hrefFor: (id: string) => string;
  wide?: boolean;
}) {
  const titleHidden = useTitleHidden();
  return (
    <nav className="tab-bar" aria-label={title}>
      <div className={wide ? "bar-inner bar-wide" : "bar-inner"}>
        <div className="tabs">
          {tabs.map((t) => (
            <a key={t.id} href={hrefFor(t.id)} className="tab" aria-current={t.id === current ? "page" : undefined}>
              {t.label}
              {t.count ? <small>{t.count}</small> : null}
            </a>
          ))}
        </div>
        {/* Repeats the h1 for sighted readers only */}
        <p className="tab-title" data-visible={titleHidden || undefined} aria-hidden="true">
          <Typeset text={title} />
        </p>
      </div>
    </nav>
  );
}

export function PageHeader({ kicker, title, lead }: { kicker: string; title: string; lead: string }) {
  return (
    <header className="page-header">
      <p className="kicker"><Typeset text={kicker} /></p>
      <h1 id={PAGE_TITLE_ID}><Typeset text={title} /></h1>
      <p className="lead"><Typeset text={lead} /></p>
    </header>
  );
}
