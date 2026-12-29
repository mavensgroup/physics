import assert from "node:assert/strict";
import { test } from "node:test";
import { givenAway } from "./choices.mjs";

const question = (right, ...wrong) => ({
  id: "q",
  correctId: "right",
  choices: [{ id: "right", text: "x".repeat(right) }, ...wrong.map((n, i) => ({ id: `w${i}`, text: "x".repeat(n) }))],
});

test("finds a right choice more than 25% longer than every other", () => {
  assert.equal(givenAway([question(126, 100, 40)]).length, 1);
  assert.equal(givenAway([question(125, 100, 40)]).length, 0);
  assert.equal(givenAway([question(60, 100, 40)]).length, 0);
});
