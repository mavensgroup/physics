import { MathTex } from "../MathTex";
import type { ParamRecord, WalkthroughStep } from "../types";
import { Typeset } from "../Typeset";
import { Button } from "../ui/Button";

export function GuidePanel({
  steps,
  index,
  onStep,
}: {
  steps: ReadonlyArray<WalkthroughStep<ParamRecord>>;
  index: number;
  onStep: (index: number) => void;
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
        <Button variant="filled" disabled={isLast} onClick={() => onStep(index + 1)}>Next</Button>
      </div>
    </section>
  );
}
