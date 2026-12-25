import { useEffect, useState, type CSSProperties } from "react";
import type { ViewDescriptor } from "../types";
import { Typeset } from "../Typeset";
import { withMinus } from "../typesetText";
import type { SubscribeToView } from "./useSimulation";

type DataView = Extract<ViewDescriptor, { kind: "bars" | "matrix" }>;

const clampPercent = (f: number) => Math.max(0, Math.min(1, f)) * 100;

function Bar({ from, to, tone }: { from: number; to: number; tone: string }) {
  const style = {
    "--from": `${clampPercent(Math.min(from, to))}%`,
    "--to": `${clampPercent(Math.max(from, to))}%`,
    "--zero": `${clampPercent(from)}%`,
  } as CSSProperties;
  return <div className="bar" data-tone={tone} style={style} aria-hidden="true" />;
}

/** Tables and bars are HTML, not canvas: the text wraps, selects, and is read by screen readers. */
export function DataFigure({ index, subscribe }: { index: number; subscribe: SubscribeToView }) {
  const [view, setView] = useState<DataView | null>(null);
  useEffect(
    () => subscribe(index, (v) => (v.kind === "bars" || v.kind === "matrix") && setView(v)),
    [index, subscribe],
  );

  if (!view) return <div className="figure-data" />;

  if (view.kind === "bars") {
    const at = (v: number) => (v - view.range[0]) / Math.max(1e-9, view.range[1] - view.range[0]);
    return (
      <div className="figure-data">
        {view.bars.map((b, i) => (
          <div key={i} className="reading">
            <div className="reading-head">
              <Typeset text={b.label} />
              <strong data-tone={b.tone}>
                {withMinus((Math.abs(b.value) < 5e-5 ? 0 : b.value).toFixed(4))} {view.unit}
              </strong>
            </div>
            <Bar from={at(0)} to={at(b.value)} tone={b.tone} />
            {b.detail && <p><Typeset text={b.detail} /></p>}
          </div>
        ))}
      </div>
    );
  }

  const { gauge } = view;
  return (
    <div className="figure-data">
      <div className="matrix-block">
        <p><Typeset text={view.symbolLatex} /></p>
        <table className="matrix">
          <tbody>
            {view.rows.map((row, r) => (
              <tr key={r}>
                {row.map((v, c) => (
                  <td key={c}>{withMinus((Math.abs(v) < 5e-4 ? 0 : v).toFixed(3))}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {gauge && (
        <div className="reading">
          <div className="reading-head">
            <Typeset text={gauge.label} />
            <strong data-tone={gauge.tone}>{withMinus(gauge.value.toFixed(3))}</strong>
          </div>
          <Bar from={0} to={gauge.value} tone={gauge.tone} />
          <p data-tone={gauge.tone}><Typeset text={gauge.statusText} /></p>
        </div>
      )}
    </div>
  );
}
