import { MathTex } from "../MathTex";
import type { Block, Inline } from "../types";

export function InlineText({ content }: { content: ReadonlyArray<Inline> }) {
  return content.map((c, i) => {
    switch (c.type) {
      case "text":
        return c.value;
      case "math":
        return <MathTex key={i} latex={c.value} />;
      case "em":
        return <em key={i}><InlineText content={c.content} /></em>;
      case "strong":
        return <strong key={i}><InlineText content={c.content} /></strong>;
      case "link":
        return (
          <a key={i} href={c.href} className="link" target="_blank" rel="noopener noreferrer">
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
    return (
      <ol key={i} className="question-list" data-list={b.type}>
        {b.items.map((item, k) => (
          <li key={k}><RichText blocks={item} /></li>
        ))}
      </ol>
    );
  });
}
