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
  init: (params: P) => S;
  step: (state: S, params: P, dt: number) => S;
  views: (state: S, params: P, lens: string) => ReadonlyArray<ViewDescriptor>;
  meters: (state: S, params: P) => ReadonlyArray<MeterReading>;
  challenges: ReadonlyArray<PredictionChallenge<P>>;
  notes: ReadonlyArray<TheorySection>;
}

export type AnyMechanicsLab = MechanicsLab<ParamRecord, unknown>;

export function defineLab<P extends ParamRecord, S>(lab: MechanicsLab<P, S>): AnyMechanicsLab {
  return lab as unknown as AnyMechanicsLab;
}

// ============================================================================
//  Multi-Course Hub Manifests (Pure Declarative Metadata)
// ============================================================================

export interface CourseResource {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  href: string;
}

/** Where a unit's notes begin inside one of the course PDFs. */
export interface UnitReading {
  /** id of an entry in the course's resources. */
  resourceId: string;
  /** Bookmark name written by LaTeX hyperref, e.g. "chapter.2" or "section.2.4". Survives repagination. */
  destination: string;
  /** Set only when the notes cover part of the unit, to say which part. */
  topic?: string;
}

// ---- Practice questions, read from src/questions/<course>/*.tex by scripts/questions.mjs ----

export type Inline =
  | { type: "text" | "math"; value: string }
  | { type: "em" | "strong"; content: ReadonlyArray<Inline> }
  | { type: "link"; href: string; content: ReadonlyArray<Inline> };

export type Block =
  | { type: "paragraph"; content: ReadonlyArray<Inline> }
  | { type: "math"; value: string }
  | { type: "parts" | "choices" | "steps"; items: ReadonlyArray<ReadonlyArray<Block>> };

export interface Question {
  kind: "conceptual" | "audit" | "lab" | "exam";
  title: ReadonlyArray<Inline>;
  body: ReadonlyArray<Block>;
  answer: ReadonlyArray<Block>;
}

export interface QuestionSet {
  sections: ReadonlyArray<{
    title: string;
    questions: ReadonlyArray<Question>;
    note: ReadonlyArray<Block>;
  }>;
}

export interface UnitQuestions {
  /** Used in the page address. */
  id: string;
  load: () => Promise<{ default: QuestionSet }>;
}

export interface CourseUnit {
  number: string;
  title: string;
  summary: string;
  reading?: UnitReading;
  questions?: UnitQuestions;
  labIds: ReadonlyArray<string>;
}

export interface CourseManifest {
  id: string;
  code: string;
  level: string;
  title: string;
  subtitle: string;
  tags: ReadonlyArray<string>;
  demoCount: number;
  workbenchCount: number;
  resources: ReadonlyArray<CourseResource>;
  units: ReadonlyArray<CourseUnit>;
  /** Drawing for the course's card on the home page. Kept out of the labs so the home page stays light. */
  cover?: () => ReadonlyArray<SketchLayer>;
  loadLabs: () => Promise<ReadonlyArray<AnyMechanicsLab>>;
}
