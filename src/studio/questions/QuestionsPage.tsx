import { useEffect, useState } from "react";
import { courseHref } from "../../routing";
import { GlobalBar, PageHeader } from "../Chrome";
import type { CourseManifest, CourseUnit, Question, QuestionSet, UnitQuestions } from "../types";
import { Typeset } from "../Typeset";
import { Button, ButtonLink } from "../ui/Button";
import { InlineText, RichText } from "./RichText";

const KIND_LABEL: Record<Question["kind"], string | null> = {
  conceptual: "Conceptual",
  audit: "Audit this AI solution",
  lab: "Modelling lab",
  exam: null, // its section heading already says so
};

function QuestionItem({ question, number }: { question: Question; number: number }) {
  const label = KIND_LABEL[question.kind];
  return (
    <article className="question">
      <p className="kicker">Question {number}{label && ` · ${label}`}</p>
      <h3><InlineText content={question.title} /></h3>
      <RichText blocks={question.body} />
      <details className="answer">
        <summary className="btn" data-variant="tonal">
          <span className="when-closed">Show answer</span>
          <span className="when-open">Hide answer</span>
        </summary>
        <div className="answer-body"><RichText blocks={question.answer} /></div>
      </details>
    </article>
  );
}

/** The one page every unit's practice questions are shown in, whatever the course. */
export function QuestionsPage({
  course,
  allCourses,
  unit,
  source,
}: {
  course: CourseManifest;
  allCourses: ReadonlyArray<CourseManifest>;
  unit: CourseUnit;
  source: UnitQuestions;
}) {
  const [set, setSet] = useState<QuestionSet | "failed" | null>(null);
  useEffect(() => {
    let cancelled = false;
    source.load().then(
      (m) => !cancelled && setSet(m.default),
      () => !cancelled && setSet("failed"),
    );
    return () => {
      cancelled = true;
    };
  }, [source]);

  return (
    <>
      <GlobalBar courses={allCourses} currentCourse={course} />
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
            {set.sections.map((section, s) => {
              // Numbers run on through the page, so "question 12" means one thing
              const before = set.sections.slice(0, s).reduce((n, x) => n + x.questions.length, 0);
              return (
              <section key={section.title}>
                <h2><Typeset text={section.title} /></h2>
                {section.questions.map((q, i) => (
                  <QuestionItem key={i} question={q} number={before + i + 1} />
                ))}
                {section.note.length > 0 && (
                  <div className="questions-note"><RichText blocks={section.note} /></div>
                )}
              </section>
              );
            })}
            <ButtonLink href={courseHref(course.id)}>Back to {course.title}</ButtonLink>
          </div>
        )}
      </main>
    </>
  );
}
