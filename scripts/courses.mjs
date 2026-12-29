// Checks the folders in Courses/ and puts their PDFs on the site.
import { copyFileSync, existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { updateWebNotes, webFolder } from "./notes.mjs";

const ROOT = fileURLToPath(new URL("../Courses/", import.meta.url));

/**
 * @param {string} folder  shown in messages, e.g. "Courses/CMech"
 * @param {Record<string, number>} files  file name -> size in bytes
 * @param {any} info  what course.ts exports
 * @returns {{ errors: string[], warnings: string[] }}
 */
export function checkCourse(folder, files, info) {
  const errors = [];
  const warnings = [];
  const wrong = (file, message) => errors.push(`${folder}/${file}: ${message}`);

  if (!info) {
    wrong("course.ts", "is missing. Start a course with: npm run new-course");
    return { errors, warnings };
  }
  if (!/^[a-z0-9-]+$/.test(info.id ?? "")) wrong("course.ts", `id "${info.id}" may use only a-z, 0-9 and -`);
  const unitIds = info.units.map((u) => u.id);
  if (new Set(unitIds).size !== unitIds.length) wrong("course.ts", "two units have the same id");

  const demos = new Map();
  for (const [file, size] of Object.entries(files)) {
    if (file.startsWith(".") || file.endsWith("~") || file === "README.md" || /^(web|colab)\//.test(file)) continue;
    if (size === 0) wrong(file, "is empty");
    const inUnits = (n) =>
      (n >= 1 && n <= info.units.length) ||
      wrong(file, `course.ts has no unit ${n}, only 1 to ${info.units.length}`);
    const demo = /^demo_u(\d+)-(\d+)(_[\w-]+)?\.ts$/.exec(file);
    const questions = /^pc_u(\d+)\.tex$/.exec(file);
    if (demo) {
      const key = `u${demo[1]}-${demo[2]}`;
      if (demos.has(key)) wrong(file, `has the same number as ${demos.get(key)}`);
      demos.set(key, file);
      inUnits(Number(demo[1]));
    } else if (questions) inUnits(Number(questions[1]));
    else if (file.startsWith("demo")) wrong(file, "demos are named like demo_u2-1_any-name.ts");
    else if (file.startsWith("pc")) wrong(file, "practice questions are named like pc_u2.tex");
    else if (file.endsWith(".pdf")) {
      if (!info.reading.some((r) => r.file === file)) warnings.push(`${folder}/${file}: not listed under "reading" in course.ts, so students won't see it`);
    } else if (file !== "course.ts" && file !== "cover.ts") warnings.push(`${folder}/${file}: not used by the site`);
  }

  for (const r of info.reading) if (!(r.file in files)) wrong("course.ts", `lists ${r.file}, which is not in the folder`);
  for (const n of info.reading.flatMap((r) => r.web ?? [])) {
    if (!(`web/chapter-${n}.json` in files)) wrong("course.ts", `lists chapter ${n} as a web page, but it has not been made from notes/ yet`);
  }
  for (const n of info.notebooks?.chapters ?? []) {
    if (!(`colab/chapter-${n}.ipynb` in files)) wrong("course.ts", `lists a notebook for chapter ${n}, but colab/programs.mjs has no such chapter`);
  }
  if (!("cover.ts" in files)) warnings.push(`${folder}: has no cover.ts yet, so its page has no opening figure`);
  const asked = info.units.filter((u) => u.inClass);
  for (const { title, inClass } of asked) {
    const { choices } = inClass;
    if (choices.length < 3 || choices.length > 4 || new Set(choices).size !== choices.length) wrong("course.ts", `the class question of "${title}" needs three or four different choices`);
    const long = choices.map((c) => [...c].length).sort((a, b) => b - a);
    if (long[0] > 20 && long[0] > 1.6 * long[1]) warnings.push(`${folder}/course.ts: one choice of "${inClass.title}" is much longer than the others, so it draws the eye`);
  }
  if (asked.length > 0) for (const u of info.units) if (!u.inClass) warnings.push(`${folder}/course.ts: "${u.title}" has no question for class yet`);
  const books = (info.references ?? []).map((r) => r.id);
  if (new Set(books).size !== books.length) wrong("course.ts", "two references have the same id");
  if (books.length === 0) warnings.push(`${folder}/course.ts: has no references yet. List the course's books, and give each unit its further study`);
  for (const u of info.units) {
    for (const { book } of u.furtherStudy ?? []) {
      if (!books.includes(book)) wrong("course.ts", `"${u.title}" sends students to "${book}", which is not under references`);
    }
    if (books.length > 0 && !u.furtherStudy?.length) warnings.push(`${folder}/course.ts: "${u.title}" has no further study`);
    if (u.chapter && info.reading.length === 0) wrong("course.ts", `"${u.title}" names a chapter, but there is no PDF`);
    for (const key of u.alsoShow ?? []) {
      if (!demos.has(key)) wrong("course.ts", `"${u.title}" also shows ${key}, but there is no demo_${key} file`);
    }
  }
  return { errors, warnings };
}

export async function readCourses(root = ROOT) {
  const courses = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith(".")) continue;
    const dir = join(root, entry.name);
    const files = Object.fromEntries(
      readdirSync(dir, { withFileTypes: true }).filter((f) => f.isFile()).map((f) => [f.name, statSync(join(dir, f.name)).size]),
    );
    // What is made for the course is listed with it, wherever it is kept
    for (const [made, from] of [["web", webFolder(dir)], ["colab", join(dir, "colab")]]) {
      if (existsSync(from)) for (const f of readdirSync(from)) files[`${made}/${f}`] = statSync(join(from, f)).size;
    }
    const source = join(dir, "course.ts");
    // Node reads course.ts directly: it is plain data once the types are ignored
    const info = files["course.ts"]
      ? (await import(`${pathToFileURL(source).href}?${statSync(source).mtimeMs}`)).default
      : undefined;
    courses.push({ name: `Courses/${entry.name}`, dir, files, info });
  }
  return courses;
}

/**
 * Brings each course's PDF up to date with the one last compiled in its private notes/ folder.
 * Returns the files it replaced.
 */
export async function updatePdfs(root = ROOT) {
  const updated = [];
  for (const { name, dir, info } of await readCourses(root)) {
    for (const { file } of info?.reading ?? []) {
      const compiled = join(dir, "notes", file);
      const published = join(dir, file);
      if (!existsSync(compiled)) continue;
      const fresh = readFileSync(compiled);
      // LaTeX may still be writing: a finished PDF ends with this marker
      if (!fresh.subarray(-1024).includes("%%EOF")) continue;
      if (existsSync(published)) {
        if (statSync(compiled).mtimeMs <= statSync(published).mtimeMs) continue;
        if (fresh.equals(readFileSync(published))) continue;
      }
      copyFileSync(compiled, published);
      updated.push(`${name}/${file}`);
    }
  }
  return updated;
}

/** Remakes the web pages of the notes whose source has changed. Returns the files it replaced and what went wrong. */
export async function updateChapters() {
  const updated = [];
  const errors = [];
  for (const course of await readCourses()) {
    try {
      updated.push(...(await updateWebNotes(course)));
    } catch (e) {
      errors.push(e.message);
    }
  }
  return { updated, errors };
}

export async function checkCourses() {
  const courses = await readCourses();
  const results = courses.map((c) => checkCourse(c.name, c.files, c.info));
  const errors = results.flatMap((r) => r.errors);
  const ids = courses.map((c) => c.info?.id);
  if (new Set(ids).size !== ids.length) errors.push("Courses: two courses have the same id");
  return { errors, warnings: results.flatMap((r) => r.warnings), count: courses.length };
}

/** Vite plugin: serves each course's listed PDFs, and the drawings of its web notes, at courses/<course id>/<file>. */
export function coursesPlugin() {
  const listed = async () =>
    (await readCourses()).flatMap(({ dir, files, info }) =>
      [...(info?.reading ?? []).map((r) => basename(r.file)), ...Object.keys(files).filter((f) => /^web\/.*\.svg$/.test(f))]
        .map((file) => ({ url: `courses/${info.id}/${file}`, path: file.startsWith("web/") ? join(webFolder(dir), basename(file)) : join(dir, file) })),
    );
  return {
    name: "courses",
    configureServer(server) {
      updatePdfs()
        .then((files) => files.forEach((f) => server.config.logger.info(`Updated ${f} from notes/`)))
        .then(updateChapters)
        .then(({ updated, errors }) => {
          updated.forEach((f) => server.config.logger.info(`Made ${f} from notes/`));
          errors.forEach((m) => server.config.logger.warn(m));
        })
        .then(checkCourses)
        .then(({ errors, warnings }) => [...errors, ...warnings].forEach((m) => server.config.logger.warn(m)));
      server.middlewares.use(async (req, res, next) => {
        const url = decodeURIComponent((req.url ?? "").split("?")[0]).slice(1);
        const pdf = /\.(pdf|svg)$/.test(url) && (await listed()).find((f) => f.url === url);
        if (!pdf || !existsSync(pdf.path)) return next();
        res.setHeader("Content-Type", pdf.url.endsWith(".svg") ? "image/svg+xml" : "application/pdf");
        res.end(readFileSync(pdf.path));
      });
    },
    async generateBundle() {
      for (const pdf of await listed()) {
        this.emitFile({ type: "asset", fileName: pdf.url, source: readFileSync(pdf.path) });
      }
    },
  };
}
