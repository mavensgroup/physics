// Unified Declarative Contract for Classical Mechanics Studio.
// Individual demos and experiments in src/labs/*.ts return ONLY physical quantities
// and semantic roles defined here — never pixel coordinates, canvas calls, or colours.

export type SemanticTone =
  | "primary"    // primary trajectory / coordinate / virtual δr
  | "secondary"  // secondary body / shifted wire / partner curve
  | "potential"  // potential V(q), conserved quantity, normal reaction N
  | "force"      // applied force, separatrix, real displacement dr, warning curve
  | "reference"  // phase-space / line of nodes / auxiliary frame
  | "neutral"    // structural track, rod, pivot, or ink body
  | "muted";     // ghost / historical / reference grid axis

export interface SketchLayer {
  role: "primary" | "secondary" | "accent";
  points: ReadonlyArray<readonly [number, number]>;
}

export type ParamRecord = Record<string, number | string>;

export type LabControl<P extends ParamRecord> =
  | {
      kind: "slider";
      key: keyof P & string;
      label: string;
      unit?: string;
      min: number;
      max: number;
      step: number;
      digits: number;
      resetsSimulation?: boolean;
    }
  | {
      kind: "segmented";
      key: keyof P & string;
      label: string;
      options: ReadonlyArray<{ value: string; label: string }>;
      resetsSimulation?: boolean;
    };

export interface MeterReading {
  id: string;
  label: string;
  value: string;
  unit?: string;
  tone?: "neutral" | "ok" | "warn" | "err";
}

// ============================================================================
//  Unified Representation Primitives (Rendered 100% by Studio Infrastructure)
// ============================================================================

export type Scene2DItem =
  | {
      type: "curve";
      points: ReadonlyArray<readonly [number, number]>;
      tone: SemanticTone;
      style?: "solid" | "dashed";
      emphasis?: "faint" | "normal" | "strong";
      label?: string;
    }
  | {
      type: "polygon";
      points: ReadonlyArray<readonly [number, number]>;
      tone: SemanticTone;
    }
  | {
      type: "vector";
      from: readonly [number, number];
      to: readonly [number, number];
      tone: SemanticTone;
      style?: "solid" | "dashed";
      label?: string;
    }
  | {
      type: "body";
      at: readonly [number, number];
      tone: SemanticTone;
      size?: "sm" | "md" | "lg";
      label?: string;
    }
  | {
      type: "rightAngle";
      at: readonly [number, number];
      dirA: readonly [number, number];
      dirB: readonly [number, number];
      tone: SemanticTone;
    };

export type Scene3DItem =
  | {
      type: "curve3d";
      points: ReadonlyArray<readonly [number, number, number]>;
      tone: SemanticTone;
      style?: "solid" | "dashed";
      emphasis?: "faint" | "normal" | "strong";
      label?: string;
    }
  | {
      type: "vector3d";
      from: readonly [number, number, number];
      to: readonly [number, number, number];
      tone: SemanticTone;
      style?: "solid" | "dashed";
      label?: string;
    }
  | {
      type: "body3d";
      at: readonly [number, number, number];
      tone: SemanticTone;
      size?: "sm" | "md" | "lg";
    };

export type ViewDescriptor =
  | {
      kind: "scene2d";
      id: string;
      title: string;
      caption: string;
      domain: { x: readonly [number, number]; y: readonly [number, number] };
      axisLabels?: { x: string; y: string };
      items: ReadonlyArray<Scene2DItem>;
    }
  | {
      kind: "plot2d";
      id: string;
      title: string;
      caption: string;
      domain: { x: readonly [number, number]; y: readonly [number, number] };
      axisLabels: { x: string; y: string };
      series: ReadonlyArray<{
        label?: string;
        points: ReadonlyArray<readonly [number, number]>;
        tone: SemanticTone;
        style?: "solid" | "dashed";
      }>;
      horizontalRules?: ReadonlyArray<{
        y: number;
        tone: SemanticTone;
        style?: "solid" | "dashed";
        label?: string;
      }>;
      markers?: ReadonlyArray<{
        at: readonly [number, number];
        tone: SemanticTone;
      }>;
    }
  | {
      kind: "scene3d";
      id: string;
      title: string;
      caption: string;
      extent: number;
      items: ReadonlyArray<Scene3DItem>;
    }
  | {
      kind: "bars";
      id: string;
      title: string;
      caption: string;
      range: readonly [number, number];
      unit: string;
      bars: ReadonlyArray<{
        label: string;
        value: number;
        detail?: string;
        tone: SemanticTone;
      }>;
    }
  | {
      kind: "matrix";
      id: string;
      title: string;
      caption: string;
      symbolLatex: string;
      rows: ReadonlyArray<ReadonlyArray<number>>;
      gauge?: {
        label: string;
        value: number;
        statusText: string;
        tone: "ok" | "warn" | "err";
      };
    }
  | {
      /** A program, with some of its lines marked. */
      kind: "code";
      id: string;
      title: string;
      caption: string;
      lines: ReadonlyArray<string>;
      /** Lines are counted from 0. */
      marks: ReadonlyArray<{ line: number; tone: SemanticTone }>;
    }
  | {
      /** Named boxes with values, in groups. A deeper group is set further in. */
      kind: "boxes";
      id: string;
      title: string;
      caption: string;
      groups: ReadonlyArray<{
        label: string;
        status?: string;
        note?: string;
        depth: number;
        tone: SemanticTone;
        /** Without a `value` the box is empty. A `tone` picks one out. */
        boxes: ReadonlyArray<{ label: string; value?: string; tone?: SemanticTone }>;
      }>;
    };

export interface WalkthroughStep<P extends ParamRecord> {
  id: string;
  title: string;
  prose: string;
  equationLatex?: string;
  lens?: string;
  patch: Partial<P>;
  pauseOnEnter?: boolean;
}

export interface PredictionChallenge<P extends ParamRecord> {
  id: string;
  kicker: string;
  question: string;
  /** A formula that helps. It waits behind "Show a hint", and stands under the explanation later. The question must be complete without it. */
  mathLatex?: string;
  setupPatch: Partial<P>;
  choices: ReadonlyArray<{ id: string; text: string }>;
  correctId: string;
  explanation: string;
}

export interface TheorySection {
  heading: string;
  paragraphs: ReadonlyArray<string>;
  equationLatex?: string;
}

export interface MechanicsLab<P extends ParamRecord = ParamRecord, S = unknown> {
  id: string;
  kind: "demo" | "exercise";
  unit: string;
  title: string;
  subtitle: string;
  tags: ReadonlyArray<string>;
  sketch: () => ReadonlyArray<SketchLayer>;
  lenses?: ReadonlyArray<{ id: string; label: string }>;
  steps?: ReadonlyArray<WalkthroughStep<P>>;
  defaultParams: P;
  controls: ReadonlyArray<LabControl<P>>;
  presets?: ReadonlyArray<{ label: string; patch: Partial<P> }>;
  dt: number;
  stepsPerFrame: number;
  /** For labs that go from move to move, not smoothly: each `step` is one move, and this many are made in a second. */
  movesPerSecond?: number;
  init: (params: P) => S;
  step: (state: S, params: P, dt: number) => S;
  /**
   * What "Data" downloads: one row of numbers for each frame, or for each move. `row` returns nothing once the run is over.
   * Column names are plain text with the unit, such as "theta (rad)", so that every program can read them.
   */
  data?: {
    /** What no control shows but a program needs to repeat the run: constants, units. Take the values from the code. */
    note?: string;
    columns: ReadonlyArray<string>;
    row: (state: S, params: P) => ReadonlyArray<number> | undefined;
  };
  views: (state: S, params: P, lens: string) => ReadonlyArray<ViewDescriptor>;
  meters: (state: S, params: P) => ReadonlyArray<MeterReading>;
  challenges: ReadonlyArray<PredictionChallenge<P>>;
  notes: ReadonlyArray<TheorySection>;
}

export type AnyMechanicsLab = MechanicsLab<ParamRecord, unknown>;

export function defineLab<P extends ParamRecord, S>(lab: MechanicsLab<P, S>): AnyMechanicsLab {
  return lab as unknown as AnyMechanicsLab;
}

// ---- Practice questions, read from Courses/<course>/pc_u*.tex by scripts/questions.mjs ----

export type Inline =
  | { type: "text" | "math"; value: string }
  | { type: "em" | "strong" | "warn" | "code"; content: ReadonlyArray<Inline> }
  /** A place a reference leads to, inside a line of text. */
  | { type: "anchor"; id: string }
  /** A numbered reference. `chapter` is set when it leads out of the page it is on; `note` for a footnote. */
  | { type: "ref"; to: string; chapter?: number; note?: boolean; content: ReadonlyArray<Inline> }
  | { type: "link"; href: string; content: ReadonlyArray<Inline> };

export type Block =
  | { type: "paragraph"; content: ReadonlyArray<Inline> }
  | { type: "math"; value: string }
  | { type: "code"; language: string; value: string }
  | { type: "parts" | "choices" | "steps"; items: ReadonlyArray<ReadonlyArray<Block>> };

export interface Question {
  kind: "conceptual" | "audit" | "lab" | "try" | "exam";
  title: ReadonlyArray<Inline>;
  body: ReadonlyArray<Block>;
  answer: ReadonlyArray<Block>;
}

export interface QuestionSet {
  sections: ReadonlyArray<{
    title: string;
    questions: ReadonlyArray<Question>;
  }>;
}

// ---- Chapters of the notes, made from their LaTeX source by scripts/notes.mjs ----

type Text = ReadonlyArray<Inline>;

/** Everything a reference can lead to. The first id is its address on the page. */
interface Labelled {
  number?: string;
  ids?: ReadonlyArray<string>;
}

export interface NotesPanel {
  image: string;
  width: number;
  height: number;
  letter?: string;
  ids?: ReadonlyArray<string>;
  caption?: Text;
}

export interface NotesQuestion {
  ids?: ReadonlyArray<string>;
  body: ReadonlyArray<NotesBlock>;
  parts: ReadonlyArray<ReadonlyArray<NotesBlock>>;
  answer?: ReadonlyArray<NotesBlock>;
}

export type NotesBlock =
  | { type: "paragraph"; content: Text }
  | ({ type: "math"; value: string } & Labelled)
  | ({ type: "heading"; level: number; content: Text } & Labelled)
  | { type: "bullets" | "numbers"; items: ReadonlyArray<ReadonlyArray<NotesBlock>> }
  | { type: "terms"; items: ReadonlyArray<{ term: Text; body: ReadonlyArray<NotesBlock> }> }
  | ({ type: "box"; kind: string; name?: string; title: Text | null; body: ReadonlyArray<NotesBlock> } & Labelled)
  | ({ type: "figure"; caption?: Text; panels: ReadonlyArray<NotesPanel> } & Labelled)
  | ({ type: "table"; caption?: Text; head: ReadonlyArray<ReadonlyArray<Text>>; rows: ReadonlyArray<ReadonlyArray<Text>> } & Labelled)
  | ({ type: "exercise"; questions: ReadonlyArray<NotesQuestion> } & Labelled)
  | { type: "code"; language: string; value: string }
  /** Panels that stand side by side on a wide screen. */
  | { type: "columns"; items: ReadonlyArray<NotesBlock> }
  /** A figure, listing or panel of one, with its caption under it. */
  | ({ type: "float"; name?: string; letter?: string; caption: Text; body: ReadonlyArray<NotesBlock> } & Labelled);

export interface NotesChapter {
  number: number;
  title: Text;
  ids: ReadonlyArray<string>;
  contents: ReadonlyArray<{ id: string; level: number; number: string; content: Text }>;
  body: ReadonlyArray<NotesBlock>;
  footnotes?: ReadonlyArray<Text>;
}

// ---- What you write in Courses/<course>/course.ts ----

/** A book students can go on to. List it once; units point to it by `id`. */
export interface Reference {
  id: string;
  /** How units name it: "Goldstein". */
  short: string;
  authors: string;
  title: string;
  /** Edition, publisher and year, because chapter numbers depend on them. */
  edition: string;
  /** Where to read it, if it is free online. */
  href?: string;
  /** What the book is good for. */
  note?: string;
  /** Who should wait before using it, and why. */
  caution?: string;
}

/** A question to guess before class and settle there. Never write the answer here: everything in this file is public. */
export interface ClassQuestion {
  title: string;
  /** One string for each paragraph. */
  question: ReadonlyArray<string>;
  /** A short program that the question is about. */
  code?: string;
  /** Three or four, of similar length, so that none can be picked by its look. */
  choices: ReadonlyArray<string>;
}

export interface UnitInfo {
  /** Web address of the unit's practice questions. Links in the notes use it, so keep it. */
  id: string;
  number: string;
  title: string;
  summary: string;
  /** Chapter of the first PDF with this unit's notes, or a list of them: [5, 6]. */
  chapter?: number | ReadonlyArray<number>;
  /** Where to read more: the books that suit this unit best, not every book. `where` is "Ch. 4–5". */
  furtherStudy?: ReadonlyArray<{ book: string; where: string }>;
  /** The question for class. */
  inClass?: ClassQuestion;
  /** Demos of other units to list here too, by number: "u2-3". */
  alsoShow?: ReadonlyArray<string>;
}

/** cover.ts: the figure at the top of the course page. It traces itself once, all lines but the accent ones in step. */
export interface CourseCover {
  /** What it shows, and what to notice. */
  caption: string;
  sketch: () => ReadonlyArray<SketchLayer>;
}

export interface CourseInfo {
  id: string;
  code: string;
  level: string;
  title: string;
  subtitle: string;
  /** `web` lists the chapters of a PDF that are web pages too. */
  reading: ReadonlyArray<{ file: string; title: string; subtitle: string; web?: ReadonlyArray<number> }>;
  /** Chapters with a Google Colab notebook, and the web address of the folder that holds them. */
  notebooks?: { folder: string; chapters: ReadonlyArray<number> };
  /** "Can you catch the AI?", at the top of the course page: an audit question of a unit (by the unit's `id`), its title, and its first wrong step, counted from 1. */
  catchTheAI?: { unit: string; question: string; wrongStep: number };
  /** The course's books, in the order you recommend them. */
  references?: ReadonlyArray<Reference>;
  /** What is still missing from the course, in a sentence or two. It stands under the list of chapters. */
  toCome?: string;
  units: ReadonlyArray<UnitInfo>;
}

// ---- What the site makes of the whole folder (src/courses.ts) ----

export interface CourseUnit extends Omit<UnitInfo, "chapter"> {
  /** Chapters of the notes that belong to this unit. */
  chapters: ReadonlyArray<number>;
  loadQuestions?: () => Promise<QuestionSet>;
}

export interface CourseLabs {
  /** Every demo and workbench once, in teaching order. */
  all: ReadonlyArray<AnyMechanicsLab>;
  /** What each unit lists, in the order of the course's units. */
  byUnit: ReadonlyArray<ReadonlyArray<AnyMechanicsLab>>;
}

export interface CourseManifest extends Omit<CourseInfo, "reading" | "units"> {
  reading: ReadonlyArray<{ href: string; title: string; subtitle: string }>;
  units: ReadonlyArray<CourseUnit>;
  cover?: CourseCover;
  labCount: number;
  /** Chapters of the notes that can be read as web pages, by number. */
  chapters: ReadonlyMap<number, () => Promise<NotesChapter>>;
  /** Where the drawings of those chapters are. */
  chapterImages: string;
  loadLabs: () => Promise<CourseLabs>;
}
