import { useEffect, useRef, useState } from "react";
import { courseHref, homeHref } from "../routing";
import { useAppearance } from "../theme/ThemeProvider";
import type { CourseManifest } from "./types";
import { Typeset } from "./Typeset";
import { IconButton } from "./ui/Button";
import { GroupLogo } from "./ui/GroupLogo";
import { Icon } from "./ui/Icon";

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
      <div className={wide ? "bar-inner bar-wide site-link" : "bar-inner site-link"}>
        <a href="https://mavens-group.github.io/lectures">← Lectures &amp; Courses</a>
      </div>
      <div className={wide ? "bar-inner bar-wide" : "bar-inner"}>
        <a href={homeHref} className="brand" data-compact={currentCourse ? "" : undefined} aria-label="Physics Courses home">
          <GroupLogo />
          <span>Physics Courses</span>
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

export const PAGE_TITLE_ID = "page-title";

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
 * On every page below the home page, and always in view: the way back up, then the page's tabs if it has any.
 * Tabs are links, so every tab has its own address and the browser's Back button works too.
 * The bar takes over the page title when the heading scrolls away.
 */
export function PageBar({
  title,
  back,
  tabs = [],
  current,
  hrefFor,
  wide,
}: {
  title: string;
  /** `label` is what shows; `to` names the page for screen readers and the tooltip. */
  back: { href: string; label: string; to: string };
  tabs?: ReadonlyArray<{ id: string; label: string; count?: number }>;
  current?: string;
  hrefFor?: (id: string) => string;
  wide?: boolean;
}) {
  const titleHidden = useTitleHidden();
  return (
    <nav className="tab-bar" aria-label={title}>
      <div className={wide ? "bar-inner bar-wide" : "bar-inner"}>
        <a href={back.href} className="back" aria-label={`${back.label}: back to ${back.to}`} title={`Back to ${back.to}`}>
          <Icon name="arrowLeft" />
          <span>{back.label}</span>
        </a>
        <div className="tabs">
          {tabs.map((t) => (
            <a key={t.id} href={hrefFor?.(t.id)} className="tab" aria-current={t.id === current ? "page" : undefined}>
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
