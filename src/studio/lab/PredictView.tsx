import { useEffect, useRef, type ReactNode } from "react";
import { MathTex } from "../MathTex";
import type { Answer } from "../progress";
import type { AnyMechanicsLab, ParamRecord } from "../types";
import { Typeset } from "../Typeset";
import { Button, ButtonLink } from "../ui/Button";

/** One question at a time: commit, then test it in the simulation, then read the explanation. */
export function PredictView({
  lab,
  index,
  onIndex,
  answers,
  workbenchHref,
  onPick,
  onCommit,
  onExplain,
  onTest,
  footer,
}: {
  lab: AnyMechanicsLab;
  index: number;
  onIndex: (index: number) => void;
  answers: Readonly<Record<string, Answer>>;
  /** Where to go after the last question, if anywhere. */
  workbenchHref?: string;
  onPick: (challengeId: string, choiceId: string) => void;
  onCommit: (challengeId: string) => void;
  onExplain: (challengeId: string) => void;
  onTest: (patch: Partial<ParamRecord>) => void;
  footer?: ReactNode;
}) {
  const article = useRef<HTMLElement>(null);
  const shown = useRef(index);
  // The next question starts at its first line, wherever the last one was left
  useEffect(() => {
    if (shown.current === index) return;
    shown.current = index;
    article.current?.scrollIntoView({ block: "start" });
    article.current?.querySelector("h2")?.focus({ preventScroll: true });
  }, [index]);

  const ch = lab.challenges[index];
  if (!ch) return null;
  const count = lab.challenges.length;
  const isLast = index === count - 1;
  const answer = answers[ch.id];
  const locked = Boolean(answer?.committed);
  const explained = locked && answer?.explained !== false;
  const correct = answer?.choiceId === ch.correctId;

  return (
    <div className="reading-column">
      <article ref={article} key={ch.id} className="challenge">
        {count > 1 && (
          <ol className="guide-progress">
            {lab.challenges.map((c, i) => (
              <li key={c.id}>
                <button
                  type="button"
                  aria-label={`Question ${i + 1} of ${count}${answers[c.id]?.committed ? ", committed" : ""}`}
                  aria-current={i === index ? "step" : undefined}
                  onClick={() => onIndex(i)}
                />
              </li>
            ))}
          </ol>
        )}
        <p className="kicker"><Typeset text={ch.kicker} /></p>
        <fieldset>
          <legend><h2 tabIndex={-1}><Typeset text={ch.question} /></h2></legend>
          <div className="choices">
            {ch.choices.map((c) => {
              const selected = answer?.choiceId === c.id;
              return (
                <label
                  key={c.id}
                  className="choice"
                  data-selected={selected || undefined}
                  data-locked={locked || undefined}
                >
                  <input
                    type="radio"
                    name={ch.id}
                    checked={selected}
                    disabled={locked}
                    onChange={() => onPick(ch.id, c.id)}
                  />
                  <Typeset text={c.text} />
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* The formula often settles the question, so it waits until the student asks for it or has answered */}
        {ch.mathLatex && !explained && (
          <details className="hint">
            <summary className="btn" data-variant="text">
              <span className="when-closed">Show a hint</span>
              <span className="when-open">Hide the hint</span>
            </summary>
            <MathTex latex={ch.mathLatex} display />
          </details>
        )}

        <div aria-live="polite">
          {locked && !explained && (
            <p className="next-move">Your answer is saved. See for yourself whether it holds. The explanation will be here when you come back.</p>
          )}
          {explained && (
            <div className="feedback" data-tone={correct ? "ok" : "warn"}>
              <h3>{correct ? "Your prediction holds" : "Your prediction doesn’t hold"}</h3>
              <p><Typeset text={ch.explanation} /></p>
              {ch.mathLatex && <MathTex latex={ch.mathLatex} display />}
            </div>
          )}
        </div>
        <div className="challenge-actions">
          {!locked && (
            <Button variant="filled" disabled={!answer} onClick={() => onCommit(ch.id)}>Commit prediction</Button>
          )}
          {explained && !isLast && (
            <Button variant="filled" onClick={() => onIndex(index + 1)}>Next question</Button>
          )}
          {explained && isLast && workbenchHref && (
            <ButtonLink variant="filled" href={workbenchHref}>Go to the Workbench</ButtonLink>
          )}
          {locked && (
            <Button variant={explained ? "tonal" : "filled"} onClick={() => onTest(ch.setupPatch)}>
              {explained ? "Test it again" : "Test it in the simulation"}
            </Button>
          )}
          {locked && !explained && (
            <Button variant="text" onClick={() => onExplain(ch.id)}>Show the explanation now</Button>
          )}
        </div>
      </article>
      {footer && <div className="reading-footer">{footer}</div>}
    </div>
  );
}
