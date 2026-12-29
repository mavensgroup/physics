import { useEffect, useId, useState } from "react";
import { backToCourseHref } from "../../routing";
import { GlobalBar, PageBar, PageHeader } from "../Chrome";
import { ClearWork } from "../lab/ClearWork";
import { clearAllWork } from "../progress";
import type { CourseManifest, CourseUnit, Inline, Question, QuestionSet } from "../types";
import { Typeset } from "../Typeset";
import { Button, ButtonLink } from "../ui/Button";
import { InlineText, RichText } from "./RichText";
import { useAttempts } from "./useAttempts";

const KIND_LABEL: Record<Question["kind"], string | null> = {
  conceptual: "Conceptual",
  audit: "Audit this AI solution",
  lab: "Modelling lab",
  try: "Try it yourself",
  exam: null, // its section heading already says so
};

/** A question's title as plain text. No two questions of a unit share one, and the notes point to it, so it stays. */
const plain = (content: ReadonlyArray<Inline>): string =>
  content.map((c) => ("value" in c ? c.value : "content" in c ? plain(c.content) : "")).join("");

function QuestionItem({
  question,
  number,
  attempt,
  onAttempt,
}: {
  question: Question;
  number: number;
  attempt: string;
  onAttempt: (text: string) => void;
}) {
  const label = KIND_LABEL[question.kind];
  const [open, setOpen] = useState(false);
  const answerId = useId();
  const tried = attempt.trim() !== "";
  return (
    <article className="question">
      <p className="kicker">Question {number}{label && ` · ${label}`}</p>
      <h3><InlineText content={question.title} /></h3>
      <RichText blocks={question.body} />
      <div className={open ? "answered" : undefined}>
        <div className="attempt">
          <label className="text-field">
            Your answer, or your first step
            <textarea rows={2} value={attempt} onChange={(e) => onAttempt(e.target.value)} />
          </label>
          <div className="attempt-actions">
            <Button aria-expanded={open} aria-controls={answerId} disabled={!open && !tried} onClick={() => setOpen(!open)}>
              {open ? "Hide answer" : "Show answer"}
            </Button>
            {!open && !tried && <Button variant="text" onClick={() => setOpen(true)}>I’m stuck, show me</Button>}
          </div>
        </div>
        <section id={answerId} className="answer" aria-label="Answer" hidden={!open}>
          <h4>Answer</h4>
          <RichText blocks={question.answer} />
        </section>
      </div>
    </article>
  );
}

/** The one page every unit's practice questions are shown in, whatever the course. */
export function QuestionsPage({
  course,
  allCourses,
  unit,
  load,
}: {
  course: CourseManifest;
  allCourses: ReadonlyArray<CourseManifest>;
  unit: CourseUnit;
  load: () => Promise<QuestionSet>;
}) {
  const [set, setSet] = useState<QuestionSet | "failed" | null>(null);
  const { attempts, saved, write, forget } = useAttempts(course.id, unit.id);
  useEffect(() => {
    let cancelled = false;
    load().then(
      (loaded) => !cancelled && setSet(loaded),
      () => !cancelled && setSet("failed"),
    );
    return () => {
      cancelled = true;
    };
  }, [load]);

  return (
    <>
      <GlobalBar courses={allCourses} currentCourse={course} />
      <PageBar
        title={`${unit.number}: Practice Questions`}
        back={{ href: backToCourseHref(course.id), label: course.title }}
      />
      <main className="page" aria-busy={set === null}>
        <PageHeader kicker={unit.number} title="Practice Questions" lead={unit.title} />
        {set === "failed" && (
          <div className="reading-column">
            <p>The questions didn’t load. Check your connection, then try again.</p>
            <Button variant="filled" onClick={() => window.location.reload()}>Reload</Button>
          </div>
        )}
        {set !== null && set !== "failed" && (
          <div className="reading-column questions">
            {!saved && (
              <p className="notice" data-tone="warn" role="alert">
                This browser isn’t saving your answers. Copy what you need before you leave this page.
              </p>
            )}
            {set.sections.map((section, s) => {
              // Numbers run on through the page, so "question 12" means one thing
              const before = set.sections.slice(0, s).reduce((n, x) => n + x.questions.length, 0);
              return (
              <section key={section.title}>
                <h2><Typeset text={section.title} /></h2>
                {section.questions.map((q, i) => (
                  <QuestionItem
                    key={i}
                    question={q}
                    number={before + i + 1}
                    attempt={attempts[plain(q.title)] ?? ""}
                    onAttempt={(text) => write(plain(q.title), text)}
                  />
                ))}
              </section>
              );
            })}
            <ButtonLink href={backToCourseHref(course.id)}>Back to {course.title}</ButtonLink>
            {Object.keys(attempts).length > 0 && (
              <div className="reading-footer">
                <ClearWork
                  place="page"
                  onClearHere={forget}
                  onClearAll={() => {
                    clearAllWork();
                    forget();
                  }}
                />
              </div>
            )}
          </div>
        )}
      </main>
    </>
  );
}
