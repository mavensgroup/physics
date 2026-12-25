// Architectural Guardrail:
// Individual experiments/demos in src/labs/ and numerical solvers in src/physics/
// must be 100% pure TypeScript data & physics — zero rendering, zero canvas calls,
// zero pixel styling, zero colours, zero DOM/window access, and zero UI imports.
// Representation belongs exclusively to src/studio/.

import { readdirSync, readFileSync } from "node:fs";

const checkedRoots = [
  new URL("../src/labs/", import.meta.url),
  new URL("../src/physics/", import.meta.url),
  new URL("../src/courses/", import.meta.url),
];

const forbidden = [
  [/\bclassName\b|\bstyle\s*[:=]/, "DOM styling (Note: use semantic style: 'solid' | 'dashed' only via ViewDescriptor)"],
  [/#[0-9a-fA-F]{3,8}\b|\brgba?\s*\(|\bhsla?\s*\(|\bvar\(--/, "colour literal or CSS variable"],
  [/from\s+["']react(-dom)?["']|from\s+["']katex["']/, "UI/rendering library import"],
  [/from\s+["']\.\.\/studio\/(?!types["'])/, "importing Studio UI/renderer internals (only ../studio/types is allowed)"],
  [/from\s+["']\.\.\/theme\//, "importing theme/palette into a lab or physics module"],
  [/import\s+["'][^"']+\.css["']/, "stylesheet import"],
  [/\bCanvasRenderingContext2D\b|\bHTMLCanvasElement\b|\bctx\./, "imperative Canvas rendering inside a lab"],
  [/\bfillStyle\b|\bstrokeStyle\b|\blineWidth\b|\bsizePx\b|\bradiusPx\b/, "pixel/stroke presentation styling inside a lab"],
  [/\bwindow\b|\bdocument\b|\brequestAnimationFrame\b|\bdevicePixelRatio\b/, "browser DOM/viewport access inside a lab"],
];

// Allow `style: "dashed"` / `style: "solid"` strictly as declarative ViewDescriptor enum properties
function isDeclarativeLineStyle(line) {
  return /\bstyle:\s*["'](solid|dashed)["']/.test(line);
}

const violations = [];

for (const root of checkedRoots) {
  const folderName = root.pathname.split("/src/")[1];
  for (const rel of readdirSync(root, { recursive: true }).map(String)) {
    if (/\.(tsx|jsx|css)$/.test(rel)) {
      violations.push(`src/${folderName}${rel}: must be a pure .ts module`);
      continue;
    }
    if (!rel.endsWith(".ts")) continue;
    const content = readFileSync(new URL(rel, root), "utf8");
    content.split("\n").forEach((line, idx) => {
      const trimmed = line.trim();
      if (trimmed.startsWith("//") || trimmed.startsWith("*")) return;
      for (const [regex, reason] of forbidden) {
        if (regex.source.includes("style") && isDeclarativeLineStyle(line) && !/\bclassName\b/.test(line)) {
          continue;
        }
        if (regex.test(line)) {
          violations.push(`src/${folderName}${rel}:${idx + 1} -> ${reason}`);
        }
      }
    });
  }
}

if (violations.length > 0) {
  console.error("Architecture check failed — labs must not contain representation/rendering code:\n" + violations.map((v) => `  - ${v}`).join("\n"));
  process.exit(1);
}

console.log("Architecture check passed: all labs and physics modules are 100% representation-free.");
