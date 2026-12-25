import { useLayoutEffect, useMemo, useRef } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import macros from "./mathMacros.json";

/** Below this an equation stops being readable, so it scrolls sideways instead. */
const SMALLEST_SCALE = 0.62;

/** Shrinks a display equation just enough to fit its column. */
function useFitWidth(html: string) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.fontSize = "";
      let scale = 1;
      // Spacing does not shrink exactly in step with the text, so check the result and correct it
      for (let pass = 0; pass < 4 && el.scrollWidth > el.clientWidth; pass++) {
        scale = Math.max(SMALLEST_SCALE, scale * (el.clientWidth / el.scrollWidth) * 0.985);
        el.style.fontSize = `${scale}em`;
      }
    };
    let width = -1;
    const observer = new ResizeObserver(() => {
      // Fitting changes the height, which must not trigger another fit
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      fit();
    });
    fit();
    observer.observe(el);
    document.fonts.addEventListener("loadingdone", fit);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", fit);
    };
  }, [html]);
  return ref;
}

export function MathTex({ latex, display = false }: { latex: string; display?: boolean }) {
  const html = useMemo(
    () => katex.renderToString(latex, {
        displayMode: display,
        throwOnError: false,
        strict: "ignore",
        macros: { ...macros },
      }),
    [latex, display],
  );
  const ref = useFitWidth(html);

  if (display) return <div ref={ref} className="math-display" dangerouslySetInnerHTML={{ __html: html }} />;
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}
