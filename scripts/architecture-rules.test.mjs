import assert from "node:assert/strict";
import { test } from "node:test";
import { checkSource } from "./architecture-rules.mjs";

const LAB = "labs/some-course/some-lab.ts";
const rejects = (path, text, ids) => assert.notEqual(checkSource(path, text, ids).length, 0, text);
const accepts = (path, text, ids) => assert.deepEqual(checkSource(path, text, ids), []);

test("labs may import types, physics and sibling labs", () => {
  accepts(LAB, `import type { X } from "../../studio/types";\nimport { rk4 } from "../../physics/integrators";\nexport * from "./other";`);
});

test("labs may not import presentation, at any depth or in any form", () => {
  rejects(LAB, `import { draw } from "../../studio/renderDescriptor";`);
  rejects(LAB, `import { useAppearance } from "../../theme/ThemeProvider";`);
  rejects(LAB, `const m = import("../../studio/lab/Workbench");`);
  rejects(LAB, `import {\n  draw,\n} from "../../studio/renderDescriptor";`);
  rejects(LAB, `import React from "react";`);
  rejects(LAB, `import "../../styles/lab.css";`);
});

test("labs may not style, draw or touch the browser", () => {
  rejects("labs/some-course/some-lab.tsx", "");
  rejects(LAB, `const c = "#ff0000";`);
  rejects(LAB, `ctx.fillRect(0, 0, 1, 1);`);
  rejects(LAB, `window.scrollTo(0, 0);`);
  accepts(LAB, `const item = { style: "dashed" };`);
});

test("courses may bring in questions, but not presentation", () => {
  accepts("courses/c.ts", `const q = () => import("../questions/c/unit.tex");`);
  rejects("courses/c.ts", `const q = () => import("../studio/questions/QuestionsPage");`);
});

test("physics may not depend on labs or the studio", () => {
  rejects("physics/x.ts", `import type { X } from "../studio/types";`);
});

test("the studio may not special-case a lab or course", () => {
  rejects("studio/lab/Workbench.tsx", `if (lab.id === "some-lab") return null;`, ["some-lab"]);
  accepts("studio/lab/Workbench.tsx", `return lab.title;`, ["some-lab"]);
});

test("colours and font sizes come from tokens", () => {
  rejects("styles/lab.css", "a { color: #fff; }");
  rejects("styles/lab.css", "a { font-size: 13px; }");
  accepts("styles/lab.css", "a { font-size: var(--text-label); color: var(--ink); }");
  accepts("styles/tokens.css", ":root { --ink: #1d1d1f; }");
});
