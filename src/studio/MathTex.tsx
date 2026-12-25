import { useMemo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

export function MathTex({ latex, display = false }: { latex: string; display?: boolean }) {
  const html = useMemo(
    () =>
      katex.renderToString(latex, {
        displayMode: display,
        throwOnError: false,
        strict: "ignore",
      }),
    [latex, display],
  );

  if (display) {
    return <div className="st-math-display" dangerouslySetInnerHTML={{ __html: html }} />;
  }
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}
