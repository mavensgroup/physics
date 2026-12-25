import { readdirSync, readFileSync } from "node:fs";
import { checkSource } from "./architecture-rules.mjs";

const src = new URL("../src/", import.meta.url);
const files = readdirSync(src, { recursive: true })
  .map((f) => String(f).replaceAll("\\", "/"))
  .filter((f) => /\.(tsx?|jsx?|css)$/.test(f));

const contentIds = files
  .filter((f) => /^(labs|courses)\/.+\.ts$/.test(f))
  .map((f) => f.split("/").pop().replace(/\.ts$/, ""))
  .filter((id) => id !== "index" && id !== "registry");

const violations = files.flatMap((f) => checkSource(f, readFileSync(new URL(f, src), "utf8"), contentIds));

if (violations.length > 0) {
  console.error(`Architecture check failed:\n${violations.map((v) => `  - ${v}`).join("\n")}`);
  process.exit(1);
}
console.log(`Architecture check passed: ${files.length} files, content and presentation are separate.`);
