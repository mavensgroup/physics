import { defineLab, type SketchLayer, type ViewDescriptor } from "../../src/studio/types";

type Params = { box: string; formula: string };

interface State {
  /** How many steps have been tried after the first, which is 1 s. */
  move: number;
  /** log₁₀ of the step and log₁₀ of the error, for the graph. */
  curve: ReadonlyArray<readonly [number, number]>;
}

const T = 1; // s, the moment at which the speed is wanted
const TRUE_SPEED = Math.cos(T); // m/s, for x = sin t
const PER_DECADE = 4; // four steps for each power of ten

interface Box {
  /** Keeps a number as this box does. */
  put: (v: number) => number;
  /** Does the box hold the times and the results too, or only the positions? */
  holdsAll: boolean;
  /** Distance between two neighbouring values near x(t) = 0.84. */
  gap: number;
  /** log₁₀ of the shortest step that is tried, and of the smallest error in the graph. */
  shortest: number;
  floor: number;
  digits: number;
}

const BOXES: Record<string, Box> = {
  real32: { put: Math.fround, holdsAll: true, gap: 2 ** -24, shortest: -7, floor: -7, digits: 9 },
  real64: { put: (v) => v, holdsAll: true, gap: 2 ** -53, shortest: -15, floor: -13, digits: 16 },
  camera: { put: (v) => Math.round(v * 1000) / 1000, holdsAll: false, gap: 1e-3, shortest: -3, floor: -4, digits: 3 },
};
const boxOf = (p: Params) => BOXES[p.box] ?? BOXES.real32!;

const stepAt = (move: number) => 10 ** (-move / PER_DECADE);

/** The speed from two positions, worked out as a program with this box does it. */
function measure(h: number, box: Box, both: boolean) {
  const keep = box.holdsAll ? box.put : (v: number) => v;
  const step = keep(h);
  const later = box.put(Math.sin(keep(T + step)));
  const earlier = box.put(Math.sin(both ? keep(T - step) : T));
  const difference = keep(later - earlier);
  const speed = keep(difference / (both ? 2 * step : step));
  return { later, earlier, difference, speed, error: Math.abs(speed - TRUE_SPEED) };
}

/** What the formula leaves out, for a short step. */
const leftOut = (h: number, both: boolean) => (both ? ((h * h) / 6) * Math.cos(T) : (h / 2) * Math.sin(T));

/** The most that rounding can do: both positions are off by up to half a gap, and so are the times at which they are taken. */
function rounding(h: number, box: Box, both: boolean) {
  const times = box.holdsAll ? TRUE_SPEED * (both ? 1.5 : 1) : 0;
  return (box.gap * (1 + times)) / (both ? 2 * h : h);
}

const point = (move: number, box: Box, both: boolean): readonly [number, number] => [
  -move / PER_DECADE,
  Math.log10(Math.max(1e-17, measure(stepAt(move), box, both).error)),
];
const lastMove = (box: Box) => -box.shortest * PER_DECADE;
const wholeCurve = (box: Box, both: boolean) => Array.from({ length: lastMove(box) + 1 }, (_, i) => point(i, box, both));

const sketch = (): ReadonlyArray<SketchLayer> => [
  { role: "secondary", points: [[-7, -7], [0, 0]] },
  { role: "primary", points: wholeCurve(BOXES.real32!, false) },
];

export default defineLab<Params, State>({
  id: "step-too-small",
  kind: "demo",
  unit: "Chapter 2.10 · How Large Is the Box?",
  title: "The Step That Was Too Small",
  subtitle: "Find a speed from two positions, a short time apart. Then make the time shorter and shorter. Does the answer get better and better?",
  tags: ["Rounding", "Cancellation", "real32 and real64"],
  sketch,

  defaultParams: { box: "real32", formula: "one" },
  controls: [
    {
      kind: "segmented",
      key: "box",
      label: "The positions are kept in",
      options: [
        { value: "real32", label: "real32" },
        { value: "real64", label: "real64" },
        { value: "camera", label: "whole mm" },
      ],
      resetsSimulation: true,
    },
    {
      kind: "segmented",
      key: "formula",
      label: "Second position",
      options: [
        { value: "one", label: "at t" },
        { value: "both", label: "at t − h" },
      ],
      resetsSimulation: true,
    },
  ],

  steps: [
    {
      id: "question",
      title: "How Fast Is It Going?",
      prose:
        "A mass swings to and fro, with x = sin t in metres. The program wants its speed at t = 1 s, but it knows only positions. So it takes two, a time h apart, and divides their difference by h. It begins with h = 1 s and makes h shorter and shorter. What will the error do?",
      equationLatex: "v \\approx \\frac{x(t+h) - x(t)}{h}",
      patch: { box: "real32", formula: "one" },
    },
    {
      id: "digits",
      title: "Where Did the Digits Go?",
      prose:
        "Run it again, and watch the two positions in the boxes. The closer they are in time, the more of their first digits are equal. The subtraction removes these, and only the last digits are left. That is where the rounding sits. Then the program divides by a tiny h, and makes the rounding large.",
      patch: { box: "real32", formula: "one" },
    },
    {
      id: "larger-box",
      title: "A Larger Box",
      prose:
        "Now the same program with real64. The grey line is the run with real32. The new one goes on falling for a long time, down to a step of about 10⁻⁸ s. Then it turns round as well. A larger box moves the best step. It does not remove it.",
      patch: { box: "real64", formula: "one" },
    },
    {
      id: "both-sides",
      title: "Look to Both Sides",
      prose:
        "Take one position a little after t, and the other a little before. The box is the same, but what the formula leaves out now falls much faster as h gets shorter. So the best step is longer, near 10⁻⁵ s, where rounding does less harm. The best error is more than a thousand times smaller than before. Here a better formula gained more than a shorter step.",
      equationLatex: "v \\approx \\frac{x(t+h) - x(t-h)}{2h}",
      patch: { box: "real64", formula: "both" },
    },
  ],

  dt: 1,
  stepsPerFrame: 1,
  movesPerSecond: 5,

  init: (p) => ({ move: 0, curve: [point(0, boxOf(p), p.formula === "both")] }),

  step(s, p) {
    const box = boxOf(p);
    if (s.move >= lastMove(box)) return s;
    const move = s.move + 1;
    return { move, curve: [...s.curve, point(move, box, p.formula === "both")] };
  },

  data: {
    note: `x = sin(t) in metres, at t = ${T} s; the true speed is cos(${T}) m/s`,
    columns: ["h (s)", "speed found (m/s)", "error (m/s)"],
    row(s, p) {
      const m = measure(stepAt(s.move), boxOf(p), p.formula === "both");
      return [stepAt(s.move), m.speed, m.error];
    },
  },

  views(s, p): ReadonlyArray<ViewDescriptor> {
    const box = boxOf(p);
    const both = p.formula === "both";
    const m = measure(stepAt(s.move), box, both);
    const ends = [0.2, box.shortest - 0.3];
    const line = (f: (h: number) => number) => ends.map((x) => [x, Math.log10(f(10 ** x))] as const);
    const before = both ? wholeCurve(box, false) : p.box === "real64" ? wholeCurve(BOXES.real32!, false) : undefined;
    const finished = s.move >= lastMove(box); // the estimates give the answer away, so they wait for the end
    const now = s.curve[s.curve.length - 1]!;
    const show = (v: number) => v.toFixed(box.digits);
    return [
      {
        kind: "plot2d",
        id: "error",
        title: "The Error, Step by Step",
        caption: "Both axes show powers of ten: −4 means 10⁻⁴. The step gets shorter towards the left. Grey: an earlier run. Dashed, at the end: what the formula leaves out, and the most that rounding can do",
        domain: { x: [box.shortest - 0.3, 0.3], y: [box.floor, 0.7] },
        axisLabels: { x: "step h (s), power of ten", y: "error" },
        series: [
          ...(before ? [{ points: before, tone: "muted" as const }] : []),
          ...(finished
            ? [
                { label: "Formula", points: line((h) => leftOut(h, both)), tone: "reference" as const, style: "dashed" as const },
                { label: "Rounding", points: line((h) => rounding(h, box, both)), tone: "force" as const, style: "dashed" as const },
              ]
            : []),
          { label: "Error", points: s.curve, tone: "primary" },
        ],
        markers: [{ at: now, tone: "primary" }],
      },
      {
        kind: "boxes",
        id: "positions",
        title: "What the Program Has in Its Boxes",
        caption: "The digits that are equal in the two positions are lost in the difference. Shown in decimal, so the last digit can be off by one",
        groups: [
          {
            label: "The positions, in metres",
            depth: 0,
            tone: "primary",
            boxes: [
              { label: "x(t + h)", value: show(m.later) },
              { label: both ? "x(t − h)" : "x(t)", value: show(m.earlier) },
              { label: "difference", value: show(m.difference), tone: "force" },
            ],
          },
          {
            label: "The speed, in metres per second",
            depth: 0,
            tone: "neutral",
            boxes: [
              { label: "found", value: m.speed.toFixed(6) },
              { label: "true", value: TRUE_SPEED.toFixed(6) },
            ],
          },
        ],
      },
    ];
  },

  meters(s, p) {
    const box = boxOf(p);
    const h = stepAt(s.move);
    const { error } = measure(h, box, p.formula === "both");
    const best = s.curve.reduce((a, b) => (b[1] < a[1] ? b : a));
    const power = (v: number) => {
      const [digits, exponent = "0"] = v.toExponential(1).split("e");
      return `${digits} × 10${[...exponent].map((c) => (c === "-" ? "⁻" : c === "+" ? "" : "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(c)])).join("")}`;
    };
    return [
      { id: "step", label: "Step h", value: power(h), unit: "s" },
      { id: "error", label: "Error now", value: power(error), unit: "m/s", tone: error > 0.05 ? "warn" : "neutral" },
      { id: "best-step", label: "Best step so far", value: power(10 ** best[0]), unit: "s" },
      { id: "best-error", label: "Its error", value: power(10 ** best[1]), unit: "m/s" },
    ];
  },

  challenges: [
    {
      id: "camera",
      kicker: "Concept check · A camera in place of a formula",
      question:
        "A camera takes a thousand pictures a second. Each one gives the position of the swinging mass, x = sin t, to the nearest millimetre. You want the speed at t = 1 s from two pictures. How far apart in time should they be?",
      setupPatch: { box: "camera", formula: "one" },
      choices: [
        { id: "closest", text: "About 1/1000 s, as close together as the camera allows." },
        { id: "between", text: "About 1/30 s, although there are many closer pictures." },
        { id: "widest", text: "About 1 s, so that a millimetre no longer matters." },
      ],
      correctId: "between",
      explanation:
        "In 1/1000 s the mass moves about half a millimetre, and the camera cannot see that: it reports 0 or 1 mm. In 1 s the speed itself changes far too much. In between, at a few hundredths of a second, the two errors are about equally large, and the speed is right to within a few hundredths of a metre per second. The millimetre plays the part that rounding plays in the computer. Every measured curve has a best step of this kind.",
    },
  ],

  notes: [
    {
      heading: "Two Errors That Pull in Opposite Directions",
      paragraphs: [
        "The formula leaves something out, because the speed changes during the time h. That error shrinks with h. For the swing it is about ½h sin t.",
        "Rounding does the opposite. Each position is off by up to half a gap g between neighbouring numbers, whatever h is. The difference can then be off by g, and this is divided by h. The times are rounded too, which adds a little more.",
        "The sum is smallest when the two are equally large. In real32 that is near h = 5 × 10⁻⁴ s, and in real64 near 2 × 10⁻⁸ s. As a rule of thumb, take the square root of the rounding error u of your kind.",
      ],
      equationLatex: "\\text{error} \\;\\lesssim\\; \\frac{h}{2}\\,|\\ddot x| + \\frac{g}{h}",
    },
    {
      heading: "And the Pendulum?",
      paragraphs: [
        "In the pendulum that went over the top, a shorter time step always helped. There the error of the method was far larger than the rounding, so nobody noticed the rounding.",
        "It was there all the same. Before you make a step shorter, ask which of the two errors you are looking at. If a shorter step makes the result worse, it is rounding, and only a better formula or a larger box will help.",
      ],
    },
  ],
});
