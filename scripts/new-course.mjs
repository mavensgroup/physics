// Starts a course that looks like all the others:   npm run new-course -- MMP "Mathematical Physics" [fortran]
//   MMP        the folder, Courses/MMP, and the name of its book, mmp.tex
//   fortran    only for a book with programs: their language
// npm run latex-setup lets LaTeX find the shared look, Courses/latex/coursebook.sty, from any folder and any editor.
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, readlinkSync, realpathSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { STYLE_FOLDER } from "./notes.mjs";

const COURSES = fileURLToPath(new URL("../Courses/", import.meta.url));

/** The files of a new course, by their path in its folder. */
export function courseFiles(folder, title, language) {
  const book = folder.toLowerCase();
  const id = title.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const text = JSON.stringify;
  return {
    "course.ts": `import type { CourseInfo } from "../../src/studio/types";

export default {
  id: ${text(id)}, // part of the web address and of students' saved work: never change it once the course is published
  code: "PHYS",
  level: "B.Sc. (Hons.) / M.Sc.",
  title: ${text(title)},
  subtitle: "One or two sentences: what the course is about, and what a student can do after it.",

  reading: [
    {
      file: "${book}.pdf",
      title: "Lecture Notes",
      subtitle: "To print, or to read offline",
      web: [1], // chapters that are web pages too
    },
  ],

  // The course's books. Units point to them by id: furtherStudy: [{ book: "...", where: "Ch. 1" }]
  references: [],

  // In order: the first is u1 in the file names, the second u2, and so on.
  units: [
    {
      id: "first", // the web address of its practice questions: choose a word before you publish
      number: "Chapter 1",
      title: "The First Chapter",
      summary: "What the chapter is about, in one or two sentences.",
      chapter: 1,
    },
  ],
} satisfies CourseInfo;
`,
    [`notes/${book}.tex`]: `\\documentclass[10pt]{scrbook}
% The look of the book is in Courses/latex/coursebook.sty, shared by all courses. Here: only what belongs to this one.
\\usepackage${language ? `[code=${language}]` : ""}{coursebook}
\\title{${title}}
\\author{Rudra Banerjee}
\\affil{Department of Physics and Nanotechnology, SRMIST}

\\begin{document}
\\frontmatter
\\maketitle
\\tableofcontents
\\mainmatter
\\include{u1}
\\end{document}
`,
    "notes/u1.tex": `% LTeX: language=en-GB
\\chapter{The First Chapter}
\\label{chap:first}

Begin with a question that the reader cannot answer yet.

\\begin{whycare}{What This Chapter Unlocks}
What the reader can do after this chapter.
\\end{whycare}

\\section{A Title That Says What Happens}
\\label{sec:first}

The first step.
`,
  };
}

/** Links texmf to the shared look. Never replaces anything that is there already. */
function latexSetup() {
  const home = execFileSync("kpsewhich", ["-var-value", "TEXMFHOME"], { encoding: "utf8" }).trim();
  const link = join(home, "tex", "latex", "coursebook");
  const there = lstatSync(link, { throwIfNoEntry: false });
  if (there) {
    const same = there.isSymbolicLink() && existsSync(link) && realpathSync(link) === realpathSync(STYLE_FOLDER);
    if (!same) throw new Error(`${link} exists and is something else${there.isSymbolicLink() ? ` (a link to ${readlinkSync(link)})` : ""}. Move it away first`);
  } else {
    mkdirSync(dirname(link), { recursive: true });
    symlinkSync(STYLE_FOLDER.replace(/\/$/, ""), link, "dir");
  }
  console.log(`LaTeX finds coursebook.sty through ${link}`);
}

function newCourse(folder, title, language) {
  if (!/^[A-Za-z][A-Za-z0-9-]*$/.test(folder ?? "") || !title || folder.toLowerCase() === "latex") {
    throw new Error('Write: npm run new-course -- MMP "Mathematical Physics"      (add fortran, python, ... if the book has programs)');
  }
  const dir = join(COURSES, folder);
  if (existsSync(dir)) throw new Error(`Courses/${folder} exists already. Nothing was changed`);
  for (const [file, content] of Object.entries(courseFiles(folder, title, language))) {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), content);
  }
  const book = `${folder.toLowerCase()}.tex`;
  console.log(`Made Courses/${folder}. Compiling ${book} ...`);
  execFileSync("latexmk", ["-pdf", ...(language ? ["-shell-escape"] : []), "-interaction=nonstopmode", book], {
    cwd: join(dir, "notes"),
    stdio: "ignore",
    env: { ...process.env, TEXINPUTS: `${STYLE_FOLDER}:${process.env.TEXINPUTS ?? ""}` },
  });
  console.log(`Done. Now:
  1. Write the title, subtitle and chapters in Courses/${folder}/course.ts
  2. Write the notes in Courses/${folder}/notes/ (private, never published)
  3. npm run check, then npm run dev to see it
  4. Add cover.ts, the opening figure, and the course's card on the Lectures & Courses page`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    const [first, ...rest] = process.argv.slice(2);
    if (first === "--latex-setup") latexSetup();
    else newCourse(first, ...rest);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
