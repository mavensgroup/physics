import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { ViewDescriptor } from "../types";
import { Typeset } from "../Typeset";
import { withMinus } from "../typesetText";
import type { SubscribeToView } from "./useSimulation";

type DataView = Extract<ViewDescriptor, { kind: "bars" | "matrix" | "code" | "boxes" }>;

export const isDataKind = (kind: ViewDescriptor["kind"]): kind is DataView["kind"] =>
  kind === "bars" || kind === "matrix" || kind === "code" || kind === "boxes";

const clampPercent = (f: number) => Math.max(0, Math.min(1, f)) * 100;

function Bar({ from, to, tone }: { from: number; to: number; tone: string }) {
  const style = {
    "--from": `${clampPercent(Math.min(from, to))}%`,
    "--to": `${clampPercent(Math.max(from, to))}%`,
    "--zero": `${clampPercent(from)}%`,
  } as CSSProperties;
  return <div className="bar" data-tone={tone} style={style} aria-hidden="true" />;
}

function Code({ view }: { view: Extract<DataView, { kind: "code" }> }) {
  const box = useRef<HTMLDivElement>(null);
  const running = view.marks.find((m) => m.tone === "primary")?.line;
  // Where the program is longer than its frame, the running line stays in sight
  useEffect(() => {
    const line = running === undefined ? undefined : box.current?.querySelectorAll("code > span")[running];
    if (!box.current || !line || box.current.scrollHeight <= box.current.clientHeight) return;
    const [frame, at] = [box.current.getBoundingClientRect(), line.getBoundingClientRect()];
    if (at.top < frame.top + at.height || at.bottom > frame.bottom - at.height) {
      box.current.scrollTop += at.top + at.height / 2 - (frame.top + frame.height / 2);
    }
  }, [running]);
  return (
    <div ref={box} className="figure-data figure-top">
      <pre className="program" tabIndex={0}>
        <code>
          {view.lines.map((line, i) => (
            <span key={i} data-tone={view.marks.find((m) => m.line === i)?.tone}>{line || " "}</span>
          ))}
        </code>
      </pre>
    </div>
  );
}

function Boxes({ view }: { view: Extract<DataView, { kind: "boxes" }> }) {
  return (
    <ol className="figure-data figure-top box-groups">
      {view.groups.map((g, i) => (
        <li key={i} data-tone={g.tone} style={{ "--depth": g.depth } as CSSProperties}>
          <div className="reading-head">
            <span>{g.label}</span>
            {g.status && <strong>{g.status}</strong>}
          </div>
          {g.boxes.length > 0 && (
            <dl>
              {g.boxes.map((b) => (
                <div key={b.label}>
                  <dt>{b.label}</dt>
                  <dd data-tone={b.tone} data-empty={b.value === undefined || undefined}>
                    {b.value === undefined ? <span className="sr-only">empty</span> : withMinus(b.value)}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          {g.note && <p>{g.note}</p>}
        </li>
      ))}
    </ol>
  );
}

/** Tables, bars, programs and boxes are HTML, not canvas: the text wraps, selects, and is read by screen readers. */
export function DataFigure({ index, subscribe }: { index: number; subscribe: SubscribeToView }) {
  const [view, setView] = useState<DataView | null>(null);
  useEffect(
    () => subscribe(index, (v) => isDataKind(v.kind) && setView(v as DataView)),
    [index, subscribe],
  );

  if (!view) return <div className="figure-data" />;

  if (view.kind === "code") return <Code view={view} />;
  if (view.kind === "boxes") return <Boxes view={view} />;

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
