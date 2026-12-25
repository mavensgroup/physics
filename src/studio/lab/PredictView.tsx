import type { ReactNode } from "react";
import { MathTex } from "../MathTex";
import type { Answer } from "../progress";
import type { AnyMechanicsLab, ParamRecord } from "../types";
import { Typeset } from "../Typeset";
import { Button } from "../ui/Button";

export function PredictView({
  lab,
  answers,
  onPick,
  onCommit,
  onTest,
  footer,
}: {
  lab: AnyMechanicsLab;
  answers: Readonly<Record<string, Answer>>;
  onPick: (challengeId: string, choiceId: string) => void;
  onCommit: (challengeId: string) => void;
  onTest: (patch: Partial<ParamRecord>) => void;
  footer?: ReactNode;
}) {
  return (
    <div className="reading-column">
      {lab.challenges.map((ch) => {
        const answer = answers[ch.id];
        const locked = Boolean(answer?.committed);
        const correct = answer?.choiceId === ch.correctId;
        return (
          <article key={ch.id} className="challenge">
            <p className="kicker"><Typeset text={ch.kicker} /></p>
            <fieldset>
              <legend><h2><Typeset text={ch.question} /></h2></legend>
              {ch.mathLatex && <MathTex latex={ch.mathLatex} display />}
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

            <div aria-live="polite">
              {locked && (
                <div className="feedback" data-tone={correct ? "ok" : "warn"}>
                  <h3>{correct ? "Your prediction holds" : "Your prediction doesn’t hold"}</h3>
                  <p><Typeset text={ch.explanation} /></p>
                </div>
              )}
            </div>
            {locked ? (
              <Button variant="filled" onClick={() => onTest(ch.setupPatch)}>Test it in the simulation</Button>
            ) : (
              <Button variant="filled" disabled={!answer} onClick={() => onCommit(ch.id)}>Commit prediction</Button>
            )}
          </article>
        );
      })}
      {footer && <div className="reading-footer">{footer}</div>}
    </div>
  );
}
