import { useEffect, useMemo, useState } from "react";
import { backToCourseHref, notesHref, questionsHref, settle } from "../../routing";
import { GlobalBar, PageBar, PAGE_TITLE_ID } from "../Chrome";
import { InlineText, ReferenceContext } from "../questions/RichText";
import { FurtherStudy } from "../References";
import type { CourseManifest, NotesChapter } from "../types";
import { Button, ButtonLink } from "../ui/Button";
import { NotesBlocks } from "./NotesBlocks";

/** Beside the text on a wide screen, folded away above it on a small one. */
function Contents({ course, chapter }: { course: CourseManifest; chapter: NotesChapter }) {
  const [wide] = useState(() => window.matchMedia("(min-width: 1080px)").matches);
  return (
    <details className="contents" open={wide}>
      <summary>In this chapter</summary>
      <nav aria-label="In this chapter">
        <ol>
          {chapter.contents.map((c) => (
            <li key={c.id} data-level={c.level}>
              <a href={notesHref(course.id, chapter.number, c.id)}>
                <span>{c.number}</span> <span><InlineText content={c.content} /></span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </details>
  );
}

/** The one page every chapter of every course's notes is read on. */
export function NotesPage({
  course,
  allCourses,
  chapter: number,
  load,
}: {
  course: CourseManifest;
  allCourses: ReadonlyArray<CourseManifest>;
  chapter: number;
  load: () => Promise<NotesChapter>;
}) {
  const [chapter, setChapter] = useState<NotesChapter | "failed" | null>(null);
  useEffect(() => {
    let cancelled = false;
    load().then(
      (loaded) => !cancelled && setChapter(loaded),
      () => !cancelled && setChapter("failed"),
    );
    return () => {
      cancelled = true;
    };
  }, [load]);

  const ready = chapter !== null && chapter !== "failed";
  // The text has just appeared: go to the place the address names
  useEffect(() => {
    if (ready) settle();
  }, [ready]);

  const pdf = course.reading[0]?.href;
  const hrefFor = useMemo(
    () => (to: string, other?: number) =>
      other === undefined || course.chapters.has(other)
        ? notesHref(course.id, other ?? number, to)
        : `${pdf}#nameddest=chapter.${other}`,
    [course, number, pdf],
  );
  const unit = course.units.find((u) => u.chapters.includes(number));

  return (
    <>
      <GlobalBar courses={allCourses} currentCourse={course} />
      <PageBar
        title={`Chapter ${number}`}
        back={{ href: backToCourseHref(course.id), label: "Course", to: course.title }}
      />
      <main className="page notes" aria-busy={chapter === null}>
        {chapter === "failed" && (
          <div>
            <p>The chapter didn’t load. Check your connection, then try again.</p>
            <Button variant="filled" onClick={() => window.location.reload()}>Reload</Button>
          </div>
        )}
        {chapter !== null && chapter !== "failed" && (
          <ReferenceContext.Provider value={hrefFor}>
            <Contents course={course} chapter={chapter} />
            <article className="chapter">
              <header>
                {chapter.ids.map((id) => <span key={id} id={id} className="anchor" />)}
                <p className="kicker">Chapter {number}</p>
                <h1 id={PAGE_TITLE_ID}><InlineText content={chapter.title} /></h1>
                <p>
                  <a href={`${pdf}#nameddest=chapter.${number}`} className="link" target="_blank" rel="noopener noreferrer">
                    PDF version
                  </a>
                </p>
              </header>
              <NotesBlocks blocks={chapter.body} images={course.chapterImages} />
              {chapter.footnotes && (
                <ol className="footnotes">
                  {chapter.footnotes.map((note, i) => <li key={i} id={`footnote-${i + 1}`}><InlineText content={note} /></li>)}
                </ol>
              )}
              {unit && <FurtherStudy course={course} unit={unit} />}
              <footer>
                {course.chapters.has(number + 1) && <ButtonLink variant="filled" href={notesHref(course.id, number + 1)}>Chapter {number + 1}</ButtonLink>}
                {unit?.loadQuestions && <ButtonLink href={questionsHref(course.id, unit.id)}>Practice questions</ButtonLink>}
                <ButtonLink href={backToCourseHref(course.id)}>Back to {course.title}</ButtonLink>
              </footer>
            </article>
          </ReferenceContext.Provider>
        )}
      </main>
    </>
  );
}
