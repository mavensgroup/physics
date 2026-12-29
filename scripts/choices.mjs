// Warns when a prediction gives its answer away: when the right choice is much longer than every other.
import { build } from "esbuild";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../Courses/", import.meta.url));
const LIMIT = 1.25;

/** The questions of one lab whose right choice is more than 25% longer than the next longest. */
export function givenAway(challenges) {
  return challenges.filter(({ choices, correctId }) => {
    const length = (c) => [...c.text].length;
    const right = choices.find((c) => c.id === correctId);
    const others = choices.filter((c) => c.id !== correctId).map(length);
    return right && others.length > 0 && length(right) > LIMIT * Math.max(...others);
  });
}

/** Reads every demo as the site does. The files import others without an extension, so Node can't load them itself. */
async function readLabs(root = ROOT) {
  const files = readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .flatMap((d) => readdirSync(join(root, d.name)).filter((f) => /^demo_u.*\.ts$/.test(f)).map((f) => `${d.name}/${f}`));
  if (files.length === 0) return [];
  const { outputFiles } = await build({
    stdin: {
      contents: `export default [${files.map((_, i) => `d${i}`).join()}];${files.map((f, i) => `import d${i} from ${JSON.stringify(`./${f}`)};`).join("")}`,
      resolveDir: root,
    },
    bundle: true, format: "esm", write: false, logLevel: "silent",
  });
  const { default: labs } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString("base64")}`);
  return labs.map((lab, i) => ({ file: `Courses/${files[i]}`, lab }));
}

export async function choiceWarnings() {
  try {
    return (await readLabs()).flatMap(({ file, lab }) =>
      givenAway(lab.challenges).map((c) => `${file}: in "${c.id}", the right choice is much longer than the others, so it can be guessed. Move its reason to the explanation`),
    );
  } catch (error) {
    // A broken demo is the type check's business
    return [`the choices could not be compared: ${error.message.split("\n")[0]}`];
  }
}
