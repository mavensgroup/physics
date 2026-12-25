import { MathTex } from "../MathTex";
import type { TheorySection } from "../types";
import { Typeset } from "../Typeset";

export function TheoryView({ sections }: { sections: ReadonlyArray<TheorySection> }) {
  let equation = 0;
  return (
    <article className="reading-column prose">
      {sections.map((s, i) => (
        <section key={s.heading}>
          <h2>
            <span className="section-number">{i + 1}</span>
            <Typeset text={s.heading} />
          </h2>
          {s.paragraphs.map((p, k) => (
            <p key={k}><Typeset text={p} /></p>
          ))}
          {s.equationLatex && (
            <div className="equation">
              <MathTex latex={s.equationLatex} display />
              <span>({++equation})</span>
            </div>
          )}
        </section>
      ))}
    </article>
  );
}
