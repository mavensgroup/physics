import { Fragment, memo, type ReactNode } from "react";
import { MathTex } from "../MathTex";
import { InlineText } from "../questions/RichText";
import type { NotesBlock, NotesPanel, NotesQuestion } from "../types";

type Of<T extends NotesBlock["type"]> = Extract<NotesBlock, { type: T }>;
interface Shared {
  images: string;
}

/** Drawings are made for 10 pt text; this brings their lettering near the size of the page's. */
const DRAWING_SCALE = 1.65;

/** The separate statements of one displayed formula: LaTeX authors put a \\qquad between them. */
export function statements(latex: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let from = 0;
  for (const m of latex.matchAll(/\\(?:begin|left)(?![a-zA-Z])|\\(?:end|right)(?![a-zA-Z])|\\qquad(?![a-zA-Z])|\\[^a-zA-Z]|[{}]/g)) {
    if (m[0] === "{" || m[0] === "\\begin" || m[0] === "\\left") depth++;
    else if (m[0] === "}" || m[0] === "\\end" || m[0] === "\\right") depth--;
    else if (m[0] === "\\qquad" && depth === 0) {
      out.push(latex.slice(from, m.index));
      from = m.index + m[0].length;
    }
  }
  return [...out, latex.slice(from)].map((s) => s.trim()).filter(Boolean);
}

/** Extra addresses, for something with more than one label. */
function Anchors({ ids = [] }: { ids?: ReadonlyArray<string> }) {
  return ids.map((id) => <span key={id} id={id} className="anchor" />);
}

function Panel({ panel, figure, images }: { panel: NotesPanel; figure?: string } & Shared) {
  return (
    <div className="panel" id={panel.ids?.[0]}>
      <img
        // A drawing keeps its name when it changes, so without this a browser would go on showing its old copy
        src={`${images}${panel.image}?v=${__BUILD__}`}
        alt={figure ? `Figure ${figure}${panel.letter ?? ""}` : "Drawing"}
        loading="lazy"
        width={Math.round(panel.width * DRAWING_SCALE)}
        height={Math.round(panel.height * DRAWING_SCALE)}
      />
      {panel.letter && (
        <p className="caption">({panel.letter}) <InlineText content={panel.caption ?? []} /></p>
      )}
    </div>
  );
}

function Figure({ block, images }: { block: Of<"figure"> } & Shared) {
  return (
    <figure id={block.ids?.[0]} className="drawing">
      <div className="panels">
        {block.panels.map((p) => <Panel key={p.image} panel={p} figure={block.number} images={images} />)}
      </div>
      {block.number && (
        <figcaption className="caption">
          <strong>Figure {block.number}.</strong> <InlineText content={block.caption ?? []} />
        </figcaption>
      )}
    </figure>
  );
}

function Table({ block }: { block: Of<"table"> }) {
  const cells = (row: Of<"table">["rows"][number], cell: (content: ReactNode, i: number) => ReactNode) =>
    row.map((c, i) => cell(<InlineText content={c} />, i));
  return (
    <figure id={block.ids?.[0]} className="notes-table">
      <div className="table-scroll">
        <table>
          {block.head.length > 0 && (
            <thead>
              {block.head.map((row, r) => <tr key={r}>{cells(row, (c, i) => <th key={i} scope="col">{c}</th>)}</tr>)}
            </thead>
          )}
          <tbody>
            {block.rows.map((row, r) => <tr key={r}>{cells(row, (c, i) => <td key={i}>{c}</td>)}</tr>)}
          </tbody>
        </table>
      </div>
      {block.number && (
        <figcaption className="caption">
          <strong>Table {block.number}.</strong> <InlineText content={block.caption ?? []} />
        </figcaption>
      )}
    </figure>
  );
}

function ExerciseQuestion({ question, images }: { question: NotesQuestion } & Shared) {
  return (
    <li id={question.ids?.[0]}>
      <NotesBlocks blocks={question.body} images={images} />
      {question.parts.length > 0 && (
        <ol className="question-list" data-list="parts">
          {question.parts.map((p, i) => <li key={i}><NotesBlocks blocks={p} images={images} /></li>)}
        </ol>
      )}
      {question.answer && (
        <details className="answer">
          <summary className="btn" data-variant="text">
            <span className="when-closed">Show answer</span>
            <span className="when-open">Hide answer</span>
          </summary>
          <div className="answer-body"><NotesBlocks blocks={question.answer} images={images} /></div>
        </details>
      )}
    </li>
  );
}

function Block({ block, images }: { block: NotesBlock } & Shared) {
  switch (block.type) {
    case "paragraph":
      return <p><InlineText content={block.content} /></p>;
    case "math":
      return (
        <div className="equation" id={block.ids?.[0]} data-rows={/\\begin\{|\\boxed/.test(block.value) || undefined}>
          <Anchors ids={block.ids?.slice(1)} />
          <div className="statements">
            {statements(block.value).map((s, i) => <MathTex key={i} latex={s} display />)}
          </div>
          {block.number && <span className="equation-number">({block.number})</span>}
        </div>
      );
    case "heading": {
      const Tag = block.level === 1 ? "h2" : block.level === 2 ? "h3" : "h4";
      return (
        <Tag id={block.ids?.[0]}>
          <Anchors ids={block.ids?.slice(1)} />
          {block.number && <span className="heading-number">{block.number}</span>} <InlineText content={block.content} />
        </Tag>
      );
    }
    case "bullets":
    case "numbers": {
      const List = block.type === "bullets" ? "ul" : "ol";
      return <List>{block.items.map((item, i) => <li key={i}><NotesBlocks blocks={item} images={images} /></li>)}</List>;
    }
    case "terms":
      return (
        <dl>
          {block.items.map((item, i) => (
            <Fragment key={i}>
              <dt><InlineText content={item.term} /></dt>
              <dd><NotesBlocks blocks={item.body} images={images} /></dd>
            </Fragment>
          ))}
        </dl>
      );
    case "box":
      return (
        <section className="box" data-kind={block.kind} id={block.ids?.[0]}>
          <p className="box-title">
            {block.name && <>{block.name}{block.number && ` ${block.number}`}{block.title && ": "}</>}
            {block.title && <InlineText content={block.title} />}
          </p>
          <NotesBlocks blocks={block.body} images={images} />
        </section>
      );
    case "code":
      return <pre className="code" data-output={block.language === "text" || undefined}><code>{block.value}</code></pre>;
    case "columns":
      return <div className="columns"><NotesBlocks blocks={block.items} images={images} /></div>;
    case "float": {
      const label = block.letter ? `(${block.letter})` : block.number && `${block.name} ${block.number}.`;
      return (
        <figure className="float" id={block.ids?.[0]}>
          <Anchors ids={block.ids?.slice(1)} />
          <NotesBlocks blocks={block.body} images={images} />
          {label && (
            <figcaption className="caption">
              <strong>{label}</strong> <InlineText content={block.caption} />
            </figcaption>
          )}
        </figure>
      );
    }
    case "figure":
      return <Figure block={block} images={images} />;
    case "table":
      return <Table block={block} />;
    case "exercise":
      return (
        <section className="exercise" id={block.ids?.[0]}>
          <h2>Exercise {block.number}</h2>
          <ol>{block.questions.map((q, i) => <ExerciseQuestion key={i} question={q} images={images} />)}</ol>
        </section>
      );
  }
}

/** Memoised: a chapter is long, and following a link inside it must not draw it again. */
export const NotesBlocks = memo(function NotesBlocks({ blocks, images }: { blocks: ReadonlyArray<NotesBlock> } & Shared) {
  return blocks.map((b, i) => <Block key={i} block={b} images={images} />);
});
