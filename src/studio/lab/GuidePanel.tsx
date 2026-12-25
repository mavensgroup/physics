import { MathTex } from "../MathTex";
import type { ParamRecord, WalkthroughStep } from "../types";
import { Typeset } from "../Typeset";
import { Button, ButtonLink } from "../ui/Button";
import type { NextTab } from "./nextTab";

export function GuidePanel({
  steps,
  index,
  onStep,
  onward,
}: {
  steps: ReadonlyArray<WalkthroughStep<ParamRecord>>;
  index: number;
  onStep: (index: number) => void;
  /** Offered in place of Next once the last step is reached. */
  onward?: NextTab;
}) {
  const step = steps[index];
  if (!step) return null;
  const isLast = index === steps.length - 1;

  return (
    <section className="guide" aria-label="Guided explanation">
      <ol className="guide-progress">
        {steps.map((s, i) => (
          <li key={s.id}>
            <button
              type="button"
              aria-label={`Step ${i + 1}: ${s.title}`}
              title={s.title}
              aria-current={i === index ? "step" : undefined}
              onClick={() => onStep(i)}
            />
          </li>
        ))}
      </ol>
      <div aria-live="polite">
        <p className="kicker">Step {index + 1} of {steps.length}</p>
        <h2><Typeset text={step.title} /></h2>
        <p className="guide-prose"><Typeset text={step.prose} /></p>
        {step.equationLatex && <MathTex latex={step.equationLatex} display />}
      </div>
      <div className="guide-nav">
        <Button disabled={index === 0} onClick={() => onStep(index - 1)}>Back</Button>
        {isLast && onward ? (
          <ButtonLink variant="filled" href={onward.href}>{onward.label}</ButtonLink>
        ) : (
          <Button variant="filled" disabled={isLast} onClick={() => onStep(index + 1)}>Next</Button>
        )}
      </div>
    </section>
  );
}
