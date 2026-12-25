import assert from "node:assert/strict";
import { test } from "node:test";
import { checkSource } from "./architecture-rules.mjs";

const LAB = "Courses/C/demo_u1-1.ts";
const rejects = (path, text, ids) => assert.notEqual(checkSource(path, text, ids).length, 0, text);
const accepts = (path, text, ids) => assert.deepEqual(checkSource(path, text, ids), []);

test("course files may import types, physics and sibling labs", () => {
  accepts(LAB, `import type { X } from "../../src/studio/types";\nimport { rk4 } from "../../src/physics/integrators";\nexport * from "./other";`);
});

test("course files may not import presentation, at any depth or in any form", () => {
  rejects(LAB, `import { draw } from "../../src/studio/renderDescriptor";`);
  rejects(LAB, `import { useAppearance } from "../../src/theme/ThemeProvider";`);
  rejects(LAB, `const m = import("../../src/studio/lab/Workbench");`);
  rejects(LAB, `import {\n  draw,\n} from "../../src/studio/renderDescriptor";`);
  rejects(LAB, `import React from "react";`);
  rejects(LAB, `import "../../src/styles/lab.css";`);
});

test("course files may not style, draw or touch the browser", () => {
  rejects("Courses/C/demo_u1-1.tsx", "");
  rejects(LAB, `const c = "#ff0000";`);
  rejects(LAB, `ctx.fillRect(0, 0, 1, 1);`);
  rejects(LAB, `window.scrollTo(0, 0);`);
  accepts(LAB, `const item = { style: "dashed" };`);
});

test("physics may not depend on labs or the studio", () => {
  rejects("src/physics/x.ts", `import type { X } from "../studio/types";`);
});

test("the studio may not special-case a lab or course", () => {
  rejects("src/studio/lab/Workbench.tsx", `if (lab.id === "some-lab") return null;`, ["some-lab"]);
  accepts("src/studio/lab/Workbench.tsx", `return lab.title;`, ["some-lab"]);
});

test("colours and font sizes come from tokens", () => {
  rejects("src/styles/lab.css", "a { color: #fff; }");
  rejects("src/styles/lab.css", "a { font-size: 13px; }");
  accepts("src/styles/lab.css", "a { font-size: var(--text-label); color: var(--ink); }");
  accepts("src/styles/tokens.css", ":root { --ink: #1d1d1f; }");
});
