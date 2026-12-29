import { createContext, useContext } from "react";
import { MathTex } from "../MathTex";
import type { Block, Inline } from "../types";

/** Where a numbered reference leads, set by the page it is on. */
export const ReferenceContext = createContext<(to: string, chapter?: number) => string>(() => "");

function Reference({ to, chapter, content }: { to: string; chapter?: number; content: ReadonlyArray<Inline> }) {
  const href = useContext(ReferenceContext)(to, chapter);
  return (
    <a href={href} className="link" {...newTab(href)}>
      <InlineText content={content} />
    </a>
  );
}

/** Pages of this site open in place, everything else in a new tab. */
const newTab = (href: string) => (href.startsWith("#") ? {} : { target: "_blank", rel: "noopener noreferrer" });

const OPENING = /[(\[]+$/;
const CLOSING = /^[,.;:!?)\]]+/;

/** Text of a neighbour of a formula, if it is text. */
const textAt = (content: ReadonlyArray<Inline>, i: number) => {
  const c = content[i];
  return c?.type === "text" ? c.value : "";
};

/** The same text without its marks: formulas as they are typed. */
export const plainText = (content: ReadonlyArray<Inline>): string =>
  content.map((c) => ("value" in c ? c.value : "content" in c ? plainText(c.content) : "")).join("");

export function InlineText({ content }: { content: ReadonlyArray<Inline> }) {
  return content.map((c, i) => {
    switch (c.type) {
      case "text": {
        // Brackets and punctuation that touch a formula are set with it, or they could end up on another line
        const after = content[i - 1]?.type === "math" ? c.value.replace(CLOSING, "") : c.value;
        return content[i + 1]?.type === "math" ? after.replace(OPENING, "") : after;
      }
      case "math": {
        const before = OPENING.exec(textAt(content, i - 1))?.[0] ?? "";
        const after = CLOSING.exec(textAt(content, i + 1))?.[0] ?? "";
        const set = (s: string) => (s ? `\\text{${s}}` : "");
        return <MathTex key={i} latex={set(before) + c.value + set(after)} />;
      }
      case "em":
        return <em key={i}><InlineText content={c.content} /></em>;
      case "strong":
        return <strong key={i}><InlineText content={c.content} /></strong>;
      case "warn":
        return <span key={i} className="warn"><InlineText content={c.content} /></span>;
      case "code":
        return <code key={i}><InlineText content={c.content} /></code>;
      case "anchor":
        return <span key={i} id={c.id} className="anchor" />;
      case "ref": {
        const link = <Reference key={i} to={c.to} chapter={c.chapter} content={c.content} />;
        return c.note ? <sup key={i}>{link}</sup> : link;
      }
      case "link":
        return (
          <a key={i} href={c.href} className="link" {...newTab(c.href)}>
            <InlineText content={c.content} />
          </a>
        );
    }
  });
}

export function RichText({ blocks }: { blocks: ReadonlyArray<Block> }) {
  return blocks.map((b, i) => {
    if (b.type === "paragraph") return <p key={i}><InlineText content={b.content} /></p>;
    if (b.type === "math") return <MathTex key={i} latex={b.value} display />;
    if (b.type === "code") return <pre key={i} className="code" data-output={b.language === "text" || undefined}><code>{b.value}</code></pre>;
    return (
      <ol key={i} className="question-list" data-list={b.type}>
        {b.items.map((item, k) => (
          <li key={k}><RichText blocks={item} /></li>
        ))}
      </ol>
    );
  });
}
