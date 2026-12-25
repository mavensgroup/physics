import { Typeset } from "../Typeset";
import { CanvasFigure } from "./CanvasFigure";
import { DataFigure } from "./DataFigure";
import type { FigureMeta, SubscribeToView } from "./useSimulation";

/** A numbered, captioned figure, set the way a paper or textbook would. */
export function Figure({
  index,
  meta,
  subscribe,
}: {
  index: number;
  meta: FigureMeta;
  subscribe: SubscribeToView;
}) {
  const isData = meta.kind === "bars" || meta.kind === "matrix";
  return (
    <figure className="figure">
      <div className="figure-frame">
        {isData ? (
          <DataFigure index={index} subscribe={subscribe} />
        ) : (
          <CanvasFigure index={index} meta={meta} subscribe={subscribe} />
        )}
        {meta.legend.length > 0 && (
          <ul className="legend">
            {meta.legend.map((l) => (
              <li key={l.label} data-tone={l.tone} data-dashed={l.dashed || undefined}>
                <Typeset text={l.label} />
              </li>
            ))}
          </ul>
        )}
      </div>
      <figcaption>
        <strong>Figure {index + 1}.</strong> <Typeset text={meta.title} />
        <span className="figure-note">
          <Typeset text={meta.caption} />
          {meta.kind === "scene3d" && " · Drag to rotate"}
        </span>
      </figcaption>
    </figure>
  );
}
