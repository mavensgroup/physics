import { useEffect, useState } from "react";
import { questionsHref } from "../../routing";
import { MathTex } from "../MathTex";
import type { CourseManifest, CourseUnit, QuestionSet } from "../types";
import { InlineText, plainText, RichText } from "./RichText";

/** One "find the flaw" question at the front door: tap the first wrong step. */
export function CatchTheAI({
  course,
  unit,
  load,
  title,
  wrongStep,
}: {
  course: CourseManifest;
  unit: CourseUnit;
  load: () => Promise<QuestionSet>;
  title: string;
  wrongStep: number;
}) {
  const [set, setSet] = useState<QuestionSet | null>(null);
  const [picked, setPicked] = useState<number>();
  useEffect(() => {
    let cancelled = false;
    // Without it the page still has everything it needs, so a failure stays quiet
    load().then((loaded) => !cancelled && setSet(loaded), () => {});
    return () => {
      cancelled = true;
    };
  }, [load]);

  const all = set?.sections.flatMap((s) => s.questions) ?? [];
  const at = all.findIndex((q) => plainText(q.title) === title);
  const question = all[at];
  const listAt = question?.body.findIndex((b) => b.type === "steps") ?? -1;
  const steps = question?.body[listAt];
  if (!question || steps?.type !== "steps") return null;

  return (
    <>
      <h3><InlineText content={question.title} /></h3>
      <RichText blocks={question.body.slice(0, listAt)} />
      <fieldset>
        <legend>Tap the first step that you think is wrong.</legend>
        <div className="choices">
          {steps.items.map((step, i) => (
            <label key={i} className="choice" data-selected={picked === i + 1 || undefined}>
              <input type="radio" name="catch-the-ai" checked={picked === i + 1} onChange={() => setPicked(i + 1)} />
              <span className="step-text">
                <span className="step-number">{i + 1}.</span>{" "}
                {step.map((b, k) =>
                  b.type === "paragraph" ? <InlineText key={k} content={b.content} />
                  : b.type === "math" ? <MathTex key={k} latex={b.value} display />
                  : null,
                )}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div aria-live="polite">
        {picked !== undefined && (
          <div className="feedback" data-tone={picked === wrongStep ? "ok" : "warn"}>
            <h4>{picked === wrongStep ? `Yes, step ${picked}` : `Not step ${picked}`}</h4>
            <p>
              {picked === wrongStep
                ? "Can you prove it, and put it right?"
                : picked < wrongStep
                  ? "This one holds. The mistake comes later."
                  : "The mistake comes earlier, and this step only follows from it."}{" "}
              <a className="link" href={questionsHref(course.id, unit.id, `question-${at + 1}`)}>
                See the full question
              </a>
            </p>
          </div>
        )}
      </div>
    </>
  );
}
