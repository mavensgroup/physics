// Makes the Google Colab notebooks of a course: Courses/<course>/colab/chapter-N.ipynb.
// colab/programs.mjs says which programs to use. Their text comes from the web chapters, so notebook and notes agree.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { webFolder } from "./notes.mjs";

const ROOT = fileURLToPath(new URL("../Courses/", import.meta.url));
const FLAGS = "-std=f2018 -Wall -Wextra -fcheck=all";

/** Every complete program and module of a chapter, by name. The first one of a name counts. */
export function programsOf(chapter) {
  const found = new Map();
  const visit = (node) => {
    if (Array.isArray(node)) node.forEach(visit);
    else if (node && typeof node === "object") {
      if (node.type === "code" && typeof node.value === "string") {
        const m = /^(program|module) (\w+)\n[\s\S]*^end \1 \2$/m.exec(node.value);
        if (m && !found.has(m[2])) found.set(m[2], node.value.trimEnd());
      } else Object.values(node).forEach(visit);
    }
  };
  visit(chapter.body);
  return found;
}

/** The titles of the labs on a practice page. */
export const labsOf = (tex) => [...tex.matchAll(/\\begin\{question\}\[lab\]\{([^}]*)\}/g)].map((m) => m[1]);

const quote = (text) => `'${text.replaceAll("'", "'\\''")}'`;

const SETUP = `# Run this cell first. It makes sure that the Fortran compiler is there.
!command -v gfortran > /dev/null || (apt-get -qq update && apt-get -qq install -y gfortran) > /dev/null
!gfortran --version | head -1

FLAGS = "${FLAGS}"

# The rest is Python, and only for drawing. You need not read it.
import os, subprocess
import matplotlib.pyplot as plt
os.environ["TERM"] = "dumb"      # plain messages from the compiler

def run(name, typed=""):
    "What the program prints, when 'typed' is typed at the keyboard."
    return subprocess.run(["./" + name], input=typed, capture_output=True, text=True).stdout

def table(name):
    "The columns of numbers in what the program prints."
    rows = []
    for line in run(name).splitlines():
        try:
            rows.append([float(word) for word in line.split()])
        except ValueError:
            pass
    width = max(len(row) for row in rows)
    return list(zip(*[row for row in rows if len(row) == width]))`;

export function makeNotebook({ site, course, chapter, title, spec, programs, unit, labs }) {
  const cells = [];
  const id = () => `cell-${cells.length + 1}`;
  const lines = (text) => text.split(/(?<=\n)/);
  const say = (text) => cells.push({ cell_type: "markdown", id: id(), metadata: {}, source: lines(text) });
  const code = (text) => cells.push({ cell_type: "code", id: id(), metadata: {}, execution_count: null, outputs: [], source: lines(text) });
  const page = `${site}#/course/${course}`;

  say(`# Chapter ${chapter}: ${title}

These are programs from [Chapter ${chapter} of the notes](${page}/notes/${chapter}), ready to run and to change.

- **Run a cell** with Shift + Enter. The first cell of each program saves it as a file. The second compiles it and runs it.
- **After a change, run both cells again.** Otherwise you run the old program.
- **Say first what you expect.** Then run it. You learn most when the two differ.
- **To keep your changes,** choose *File → Save a copy in Drive*.`);
  code(SETUP);

  const written = new Set();
  spec.programs.forEach((p, i) => {
    say(`## ${i + 1}. ${p.title}\n\n${p.about}`);
    for (const [file, text] of Object.entries(p.data ?? {})) code(`%%writefile ${file}\n${text}`);
    const names = p.files ?? [p.name];
    for (const name of names) {
      if (written.has(name)) continue;
      const text = p.code?.[name] ?? programs.get(name);
      if (!text) throw new Error(`chapter ${chapter}: there is no program or module "${name}" in the web chapter`);
      code(`%%writefile ${name}.f90\n${text}`);
      written.add(name);
    }
    const build = `!gfortran $FLAGS ${(p.order ?? names).map((n) => `${n}.f90`).join(" ")} -o ${p.name}`;
    // One line for each thing typed. A real line break would end the ! command
    const typed = p.typed ? `printf '%s\\n' ${p.typed.split("\n").map(quote).join(" ")} | ` : "";
    code(`${p.before ? `${p.before}\n` : ""}${build} && ${typed}./${p.name}`);
    if (p.plot) code(`# Draws the result. This is Python; just run it.\n${p.plot.trim()}\nplt.show()`);
    say(`**Try this**\n\n${p.tries.map((t) => `- ${t}`).join("\n")}`);
  });

  if (labs.length > 0) {
    say(`## Labs\n\nThe questions and their answers are on the [practice page of this chapter](${page}/questions/${unit}). Do a lab here before you look at its answer.`);
    labs.forEach((lab, i) => {
      say(`### ${lab}`);
      code(`%%writefile lab${i + 1}.f90\nprogram lab${i + 1}\n  use, intrinsic :: iso_fortran_env, only: wp => real64\n  implicit none\n\n  ! your program\n\nend program lab${i + 1}`);
      code(`!gfortran $FLAGS lab${i + 1}.f90 -o lab${i + 1} && ./lab${i + 1}`);
    });
  }

  return {
    cells,
    metadata: { colab: { provenance: [] }, kernelspec: { display_name: "Python 3", name: "python3" }, language_info: { name: "python" } },
    nbformat: 4,
    nbformat_minor: 5,
  };
}

/** Brings the notebooks of every course up to date. Returns the files that changed, and what went wrong. */
export async function updateNotebooks(root = ROOT) {
  const updated = [];
  const errors = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const dir = join(root, entry.name);
    const source = join(dir, "colab", "programs.mjs");
    if (!entry.isDirectory() || !existsSync(source)) continue;
    const { default: plan } = await import(pathToFileURL(source).href);
    const { default: info } = await import(pathToFileURL(join(dir, "course.ts")).href);
    for (const [number, spec] of Object.entries(plan.chapters)) {
      const file = `Courses/${entry.name}/colab/chapter-${number}.ipynb`;
      try {
        const chapter = JSON.parse(readFileSync(join(webFolder(dir), `chapter-${number}.json`), "utf8"));
        const at = info.units.findIndex((u) => [u.chapter].flat().includes(Number(number)));
        const practice = join(dir, `pc_u${at + 1}.tex`);
        const notebook = makeNotebook({
          site: plan.site,
          course: info.id,
          chapter: number,
          title: info.units[at].title,
          spec,
          programs: programsOf(chapter),
          unit: info.units[at].id,
          labs: existsSync(practice) ? labsOf(readFileSync(practice, "utf8")) : [],
        });
        const text = `${JSON.stringify(notebook, null, 1)}\n`;
        const target = join(root, "..", file);
        if (!existsSync(target) || readFileSync(target, "utf8") !== text) {
          writeFileSync(target, text);
          updated.push(file);
        }
      } catch (error) {
        errors.push(`${file}: ${error.message}`);
      }
    }
  }
  return { updated, errors };
}
