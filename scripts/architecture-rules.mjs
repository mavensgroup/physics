// The rules behind `npm run check:arch`, kept free of file access so they can be tested.
//
//   questions               = content, in LaTeX. Checked by questions.mjs when it is read.
//   labs, physics, courses  = content. Pure TypeScript: no markup, colour, canvas or DOM.
//   studio, theme, styles   = presentation. One template for all content: it may never
//                             name an individual lab or course.
import { posix } from "node:path";
import ts from "typescript";

/** Each content layer may import only from these places (paths relative to src/). */
const ALLOWED_IMPORTS = {
  labs: ["labs/", "physics/", "studio/types"],
  physics: ["physics/"],
  courses: ["courses/", "labs/", "questions/", "studio/types"],
};

const FORBIDDEN_IN_CONTENT = [
  [/\bclassName\b|\bstyle\s*[:=](?!\s*["'](?:solid|dashed)["'])/, "presentation styling (only style: \"solid\" | \"dashed\" is allowed)"],
  [/#[0-9a-fA-F]{3,8}\b|\brgba?\s*\(|\bhsla?\s*\(|\bvar\(--/, "colour literal or CSS variable"],
  [/\bCanvasRenderingContext2D\b|\bHTMLCanvasElement\b|\bctx\./, "canvas drawing"],
  [/\bfillStyle\b|\bstrokeStyle\b|\blineWidth\b|\bsizePx\b|\bradiusPx\b/, "pixel styling"],
  [/\bwindow\b|\bdocument\b|\brequestAnimationFrame\b|\bdevicePixelRatio\b/, "browser access"],
];

const COLOUR_LITERAL = /#[0-9a-fA-F]{3,8}\b(?![^(]*\.svg)|\brgba?\(|\bhsla?\(/;

function isComment(line) {
  const t = line.trim();
  return t.startsWith("//") || t.startsWith("*") || t.startsWith("/*");
}

/**
 * @param {string} path   file path relative to src/, with forward slashes
 * @param {string} text   file contents
 * @param {ReadonlyArray<string>} contentIds  ids of every lab and course
 * @returns {string[]} violations
 */
export function checkSource(path, text, contentIds = []) {
  const layer = path.split("/")[0];
  const found = [];
  const eachLine = (visit) =>
    text.split("\n").forEach((line, i) => {
      if (!isComment(line)) visit(line, (reason) => found.push(`src/${path}:${i + 1} -> ${reason}`));
    });

  if (layer in ALLOWED_IMPORTS) {
    if (!path.endsWith(".ts")) return [`src/${path} -> content must be a pure .ts module`];

    for (const { fileName } of ts.preProcessFile(text, true, true).importedFiles) {
      const target = fileName.startsWith(".")
        ? posix.normalize(posix.join(posix.dirname(path), fileName)).replace(/\.ts$/, "")
        : null;
      const ok =
        target !== null &&
        ALLOWED_IMPORTS[layer].some((a) => (a.endsWith("/") ? target.startsWith(a) : target === a));
      if (!ok) found.push(`src/${path} -> may not import "${fileName}"`);
    }
    eachLine((line, report) => {
      for (const [pattern, reason] of FORBIDDEN_IN_CONTENT) if (pattern.test(line)) report(reason);
    });
    return found;
  }

  eachLine((line, report) => {
    for (const id of contentIds) {
      if (line.includes(id)) report(`shared presentation may not special-case "${id}"`);
    }
    if (path !== "styles/tokens.css" && COLOUR_LITERAL.test(line)) report("colours belong in styles/tokens.css");
    if (path.endsWith(".css") && path !== "styles/tokens.css" && /font-size:(?!\s*(?:var\(|inherit))/.test(line)) {
      report("font sizes must use a --text-* token");
    }
  });
  return found;
}
