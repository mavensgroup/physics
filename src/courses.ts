/// <reference types="vite/client" />
import type { AnyMechanicsLab, CourseCover, CourseInfo, CourseManifest, NotesChapter, QuestionSet } from "./studio/types";

// Builds every course from its folder in Courses/. The file names say where things go:
//   demo_u2-1_any-name.ts   first demo or workbench of unit 2
//   cover.ts                the figure at the top of the course page
//   pc_u2.tex               practice questions of unit 2
// and from web/<course>/, chapter-1.json: chapter 1 of the notes, made by scripts/notes.mjs
//   colab/chapter-1.ipynb   its programs as a notebook, made by scripts/notebooks.mjs
// scripts/courses.mjs checks the names and serves the PDFs.

const infos = import.meta.glob<CourseInfo>("../Courses/*/course.ts", { eager: true, import: "default" });
const covers = import.meta.glob<CourseCover>("../Courses/*/cover.ts", { eager: true, import: "default" });
const demos = import.meta.glob<AnyMechanicsLab>("../Courses/*/demo_u*.ts", { import: "default" });
const questions = import.meta.glob<QuestionSet>("../Courses/*/pc_u*.tex", { import: "default" });
const chapters = import.meta.glob<NotesChapter>("../web/*/chapter-*.json", { import: "default" });

interface DemoFile {
  key: string;
  unit: number;
  place: number;
  load: () => Promise<AnyMechanicsLab>;
}

function demosIn(folder: string): DemoFile[] {
  return Object.entries(demos)
    .flatMap(([path, load]) => {
      const m = path.startsWith(folder) && /\/demo_u(\d+)-(\d+)(?:_[^/]*)?\.ts$/.exec(path);
      return m ? [{ key: `u${m[1]}-${m[2]}`, unit: Number(m[1]), place: Number(m[2]), load }] : [];
    })
    .sort((a, b) => a.unit - b.unit || a.place - b.place);
}

function build(path: string, info: CourseInfo): CourseManifest {
  const folder = path.slice(0, path.lastIndexOf("/") + 1);
  const files = demosIn(folder);
  return {
    ...info,
    cover: covers[`${folder}cover.ts`],
    labCount: files.length,
    chapters: new Map(
      (info.reading[0]?.web ?? []).flatMap((n) => {
        const load = chapters[`${folder.replace("/Courses/", "/web/")}chapter-${n}.json`];
        return load ? [[n, load] as const] : [];
      }),
    ),
    chapterImages: `./courses/${info.id}/web/`,
    reading: info.reading.map((r) => ({ ...r, href: `./courses/${info.id}/${r.file}?v=${__BUILD__}` })),
    units: info.units.map(({ chapter = [], ...unit }, i) => ({ ...unit, chapters: [chapter].flat(), loadQuestions: questions[`${folder}pc_u${i + 1}.tex`] })),
    loadLabs: async () => {
      const labs = await Promise.all(files.map((f) => f.load()));
      const at = (keep: (f: DemoFile) => boolean) => labs.filter((_, i) => keep(files[i]!));
      return {
        all: labs,
        byUnit: info.units.map((unit, i) => [
          ...at((f) => f.unit === i + 1),
          ...at((f) => unit.alsoShow?.includes(f.key) ?? false),
        ]),
      };
    },
  };
}

export const COURSES: ReadonlyArray<CourseManifest> = Object.entries(infos)
  .map(([path, info]) => build(path, info))
  .sort((a, b) => a.title.localeCompare(b.title));
