import { applyMat3, mulMat3, rotX, rotY, rotZ, type Mat3, type Vec3 } from "../../src/physics/linalg3d";
import { defineLab, type Scene3DItem, type SketchLayer, type ViewDescriptor } from "../../src/studio/types";

type BookParams = {
  pair: string;
  order: string;
  angleDeg: number;
};

interface BookState {
  t: number;
}

const T_TURN1 = 1.1;
const T_PAUSE = 1.4;
const T_TURN2 = 2.5;
const T_CYCLE = 4.2;

function axisRot(axis: "x" | "y" | "z", rad: number): Mat3 {
  if (axis === "x") return rotX(rad);
  if (axis === "y") return rotY(rad);
  return rotZ(rad);
}

function axesForPair(pair: string): readonly ["x" | "y" | "z", "x" | "y" | "z"] {
  if (pair === "xy") return ["x", "y"];
  if (pair === "yz") return ["y", "z"];
  return ["x", "z"];
}

/** Goldstein passive transformation R = turnᵀ (space components → body components). */
function passiveFromActive(turn: Mat3): Mat3 {
  return [
    [turn[0][0], turn[1][0], turn[2][0]],
    [turn[0][1], turn[1][1], turn[2][1]],
    [turn[0][2], turn[1][2], turn[2][2]],
  ];
}

function smoothProgress(u: number): number {
  const c = Math.max(0, Math.min(1, u));
  return c * c * (3 - 2 * c);
}

function activeSequence(pair: string, order: string, angleDeg: number, t: number): {
  liveTurn: Mat3;
  liveOpposite: Mat3;
  finalChosen: Mat3;
  finalOpposite: Mat3;
} {
  const [axA, axB] = axesForPair(pair);
  const first = order === "ba" ? axB : axA;
  const second = order === "ba" ? axA : axB;
  const rad = (angleDeg * Math.PI) / 180;

  const p1 = smoothProgress(t / T_TURN1);
  const p2 = t <= T_PAUSE ? 0 : smoothProgress((t - T_PAUSE) / (T_TURN2 - T_PAUSE));

  const liveTurn = mulMat3(axisRot(second, p2 * rad), axisRot(first, p1 * rad));
  const liveOpposite = mulMat3(axisRot(first, p2 * rad), axisRot(second, p1 * rad));
  const finalChosen = mulMat3(axisRot(second, rad), axisRot(first, rad));
  const finalOpposite = mulMat3(axisRot(first, rad), axisRot(second, rad));
  return { liveTurn, liveOpposite, finalChosen, finalOpposite };
}

function frobeniusDiffOverRoot2(a: Mat3, b: Mat3): number {
  let sum = 0;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const d = a[r]![c]! - b[r]![c]!;
      sum += d * d;
    }
  }
  return Math.sqrt(sum / 2);
}

function bookWireframe(turn: Mat3, tone: "primary" | "muted", ghost: boolean): Scene3DItem[] {
  // Asymmetric book: spine along +x (half-length 0.58), top edge along +y (0.82), front cover +z (0.12).
  const a = 0.58;
  const b = 0.82;
  const c = 0.12;
  const raw: ReadonlyArray<Vec3> = [
    [-a, -b, -c],
    [a, -b, -c],
    [a, b, -c],
    [-a, b, -c],
    [-a, -b, c],
    [a, -b, c],
    [a, b, c],
    [-a, b, c],
  ];
  const pts = raw.map((v) => applyMat3(turn, v));
  const bottom: Vec3[] = [pts[0]!, pts[1]!, pts[2]!, pts[3]!, pts[0]!];
  const top: Vec3[] = [pts[4]!, pts[5]!, pts[6]!, pts[7]!, pts[4]!];
  // Spine highlight on the +x edge of the top cover so orientation is unmistakable.
  const spineMark: Vec3[] = [
    applyMat3(turn, [a * 0.82, -b * 0.82, c]),
    applyMat3(turn, [a * 0.82, b * 0.82, c]),
  ];
  const dashProp = ghost ? ({ style: "dashed" } as const) : ({ style: "solid" } as const);
  const items: Scene3DItem[] = [
    { type: "curve3d", points: bottom, tone, ...dashProp, emphasis: ghost ? "faint" : "normal" },
    { type: "curve3d", points: top, tone, ...dashProp, emphasis: ghost ? "faint" : "strong" },
    { type: "curve3d", points: spineMark, tone: ghost ? "muted" : "secondary", ...dashProp },
  ];
  for (let k = 0; k < 4; k++) {
    items.push({
      type: "curve3d",
      points: [pts[k]!, pts[k + 4]!],
      tone,
      ...dashProp,
      emphasis: ghost ? "faint" : "normal",
    });
  }
  return items;
}

function buildSketch(): ReadonlyArray<SketchLayer> {
  const quad: Array<readonly [number, number]> = [];
  for (let i = 0; i <= 50; i++) {
    const x = i / 50;
    quad.push([x * 1.4, x * x * 1.2]);
  }
  return [
    {
      role: "primary",
      points: [
        [0, 0.2],
        [0.65, 0.2],
        [0.85, 0.75],
        [0.2, 0.75],
        [0, 0.2],
      ],
    },
    { role: "accent", points: quad },
  ];
}

export default defineLab<BookParams, BookState>({
  id: "noncommuting-book-rotations",
  kind: "demo",
  unit: "Chapter 4.2 · Finite vs. Infinitesimal Rotations",
  title: "Two Turns of a Book: Why Finite Rotations Fail to Commute",
  subtitle:
    "Apply the same two turns in opposite orders to a book, then shrink the angle ε from 90° down to 1° and watch the order mismatch vanish as ε².",
  tags: ["SO(3)", "Non-Commutativity", "Infinitesimal Rotations", "Angular Velocity"],
  sketch: buildSketch,
  lenses: [
    { id: "matrix", label: "Rotation Matrix · R_BA vs R_AB" },
    { id: "scaling", label: "Small-Angle Limit · O(ε²)" },
  ],
  steps: [
    {
      id: "ninety-xz",
      title: "1. Two 90° Turns: x First, Then z",
      prose:
        "Start with the book flat on the desk: spine along +X, top edge along +Y, front cover facing straight up (+Z). Turn it +90° around fixed X, then +90° around fixed Z. Read the third row of Goldstein's passive matrix R_x(90°) R_z(90°) (or follow the solid cover normal n_1): the front cover ends facing East (+X). The dashed outline shows where the opposite order lands.",
      equationLatex:
        "\\mathsf{R}_x(90^\\circ)\\mathsf{R}_z(90^\\circ) = \\begin{pmatrix} 0 & 1 & 0 \\\\ 0 & 0 & 1 \\\\ 1 & 0 & 0 \\end{pmatrix} \\implies \\hat{\\mathbf{n}}_{\\text{cover}} = +\\hat{\\mathbf{X}}",
      patch: { pair: "xz", order: "ab", angleDeg: 90 },
    },
    {
      id: "ninety-zx",
      title: "2. Reverse the Order: z First, Then x",
      prose:
        "Keep the exact same two 90° turns, but apply Z first and X second. Now the cover ends facing South (−Y), 90° away from the first result, and six entries of the passive matrix have changed. Because vectors must commute under addition, finite rotation angles cannot form a vector.",
      equationLatex:
        "\\mathsf{R}_z(90^\\circ)\\mathsf{R}_x(90^\\circ) = \\begin{pmatrix} 0 & 0 & 1 \\\\ -1 & 0 & 0 \\\\ 0 & -1 & 0 \\end{pmatrix} \\implies \\hat{\\mathbf{n}}_{\\text{cover}} = -\\hat{\\mathbf{Y}}",
      patch: { pair: "xz", order: "ba", angleDeg: 90 },
    },
    {
      id: "shrink-twenty-five",
      title: "3. Shrink the Angle to 25°",
      prose:
        "Reduce both turns from 90° to 25° (0.436 rad) and switch to the Small-Angle Limit lens. Although 25° is still more than a quarter of a right angle, the matrix commutator norm ‖ΔR‖/√2 has already dropped more than ninefold to 0.19, hugging the quadratic curve ε².",
      equationLatex:
        "\\mathsf{R}_a(\\varepsilon)\\mathsf{R}_b(\\varepsilon) - \\mathsf{R}_b(\\varepsilon)\\mathsf{R}_a(\\varepsilon) = \\mathcal{O}(\\varepsilon^2)",
      lens: "scaling",
      patch: { pair: "xz", order: "ab", angleDeg: 25 },
    },
    {
      id: "infinitesimal-rescue",
      title: "4. Infinitesimal Turns Commute: Rescuing ω",
      prose:
        "Shrink ε to 5° (and drag the slider all the way down to 1°). The solid and dashed books become indistinguishable: at 5° (0.0873 rad), ‖ΔR‖/√2 = 0.00760 vs. ε² = 0.00762; at 1°, it falls to 0.000305. Dropping O(dθ²) makes infinitesimal rotations commute, so ω = dθ/dt is a genuine vector.",
      equationLatex:
        "(\\mathsf{I} + \\dd\\mathsf{\\Theta}_a)(\\mathsf{I} + \\dd\\mathsf{\\Theta}_b) = \\mathsf{I} + \\dd\\mathsf{\\Theta}_a + \\dd\\mathsf{\\Theta}_b + \\mathcal{O}(\\dd\\theta^2)",
      lens: "scaling",
      patch: { pair: "xz", order: "ab", angleDeg: 5 },
    },
  ],
  defaultParams: {
    pair: "xz",
    order: "ab",
    angleDeg: 90,
  },
  controls: [
    {
      kind: "segmented",
      key: "pair",
      label: "Pair of Space Axes",
      options: [
        { value: "xz", label: "X and Z axes" },
        { value: "xy", label: "X and Y axes" },
        { value: "yz", label: "Y and Z axes" },
      ],
      resetsSimulation: true,
    },
    {
      kind: "segmented",
      key: "order",
      label: "Order of Turns",
      options: [
        { value: "ab", label: "1st axis, then 2nd" },
        { value: "ba", label: "2nd axis, then 1st" },
      ],
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "angleDeg",
      label: "Turn angle ε",
      unit: "°",
      min: 1,
      max: 90,
      step: 1,
      digits: 0,
      resetsSimulation: false,
    },
  ],
  dt: 0.016,
  stepsPerFrame: 1,

  init() {
    return { t: 0 };
  },

  step(s, _q, dt) {
    let t = s.t + dt;
    if (t >= T_CYCLE) t = 0;
    return { t };
  },

  views(s, q, lens) {
    const { liveTurn, liveOpposite, finalChosen, finalOpposite } = activeSequence(q.pair, q.order, q.angleDeg, s.t);
    const nLive = applyMat3(liveTurn, [0, 0, 1.05]);
    const nOpp = applyMat3(liveOpposite, [0, 0, 1.05]);

    const items3d: Scene3DItem[] = [
      { type: "vector3d", from: [0, 0, 0], to: [1.22, 0, 0], tone: "muted", style: "dashed", label: "X" },
      { type: "vector3d", from: [0, 0, 0], to: [0, 1.22, 0], tone: "muted", style: "dashed", label: "Y" },
      { type: "vector3d", from: [0, 0, 0], to: [0, 0, 1.25], tone: "muted", style: "dashed", label: "Z" },
      ...bookWireframe(liveOpposite, "muted", true),
      { type: "vector3d", from: [0, 0, 0], to: nOpp, tone: "force", style: "dashed", label: "n_opp" },
      ...bookWireframe(liveTurn, "primary", false),
      { type: "vector3d", from: [0, 0, 0], to: nLive, tone: "potential", label: "n" },
    ];

    if (s.t >= T_TURN2 - 1e-3) {
      items3d.push({
        type: "vector3d",
        from: nOpp,
        to: nLive,
        tone: "force",
        label: "Δn",
      });
    }

    const bookView: ViewDescriptor = {
      kind: "scene3d",
      id: "book-3d",
      title: "Book Orientation vs. Reversed Order (Dashed)",
      caption: "Solid book & cover normal n: chosen order · Dashed book & n_opp: opposite order",
      extent: 1.35,
      items: items3d,
    };

    const rChosen = passiveFromActive(finalChosen);
    const rOpposite = passiveFromActive(finalOpposite);
    const commNorm = frobeniusDiffOverRoot2(rChosen, rOpposite);
    const epsRad = (q.angleDeg * Math.PI) / 180;

    if (lens === "scaling") {
      const exactCurve: Array<readonly [number, number]> = [];
      const quadCurve: Array<readonly [number, number]> = [];
      const [axA, axB] = axesForPair(q.pair);
      for (let deg = 0; deg <= 90; deg += 2) {
        const r = (deg * Math.PI) / 180;
        const m1 = passiveFromActive(mulMat3(axisRot(axB, r), axisRot(axA, r)));
        const m2 = passiveFromActive(mulMat3(axisRot(axA, r), axisRot(axB, r)));
        exactCurve.push([deg, frobeniusDiffOverRoot2(m1, m2)]);
        quadCurve.push([deg, Math.min(2.2, r * r)]);
      }
      return [
        bookView,
        {
          kind: "plot2d",
          id: "commutator-scaling",
          title: "Order Mismatch ‖R_AB − R_BA‖/√2 vs. Angle ε",
          caption: "Exact matrix difference compared with the small-angle quadratic law ε² (with ε in radians)",
          domain: { x: [0, 90], y: [0, 2.0] },
          axisLabels: { x: "Turn angle ε (°)", y: "Mismatch norm" },
          series: [
            { label: "ε² (rad²)", points: quadCurve, tone: "reference", style: "dashed" },
            { label: "Exact ‖ΔR‖/√2", points: exactCurve, tone: "primary" },
          ],
          markers: [{ at: [q.angleDeg, commNorm], tone: "force" }],
        },
      ];
    }

    const ratioTo90 = commNorm / Math.sqrt(3);
    const statusTone = commNorm < 0.02 ? "ok" : commNorm < 0.25 ? "warn" : "err";
    const statusText =
      commNorm < 0.02
        ? "Small-angle regime: ‖ΔR‖/√2 ≈ ε², so the two orders commute to first order in ε."
        : `Finite-angle non-commutativity: reversing the order shifts the matrix by ‖ΔR‖/√2 = ${commNorm.toFixed(3)} (vs. ε² = ${(epsRad * epsRad).toFixed(3)}).`;

    return [
      bookView,
      {
        kind: "matrix",
        id: "passive-product",
        title: "Resulting Passive Rotation Matrix R",
        caption: "Row 3 gives the space components of the book's front-cover normal n",
        symbolLatex: "R = R_1 R_2 (Goldstein Space → Body Matrix)",
        rows: rChosen,
        gauge: {
          label: "Relative Order Mismatch   ‖R_AB − R_BA‖ / ‖ΔR_90°‖",
          value: ratioTo90,
          tone: statusTone,
          statusText,
        },
      },
    ];
  },

  meters(_s, q) {
    const { finalChosen, finalOpposite } = activeSequence(q.pair, q.order, q.angleDeg, T_TURN2);
    const rChosen = passiveFromActive(finalChosen);
    const rOpposite = passiveFromActive(finalOpposite);
    const commNorm = frobeniusDiffOverRoot2(rChosen, rOpposite);
    const epsRad = (q.angleDeg * Math.PI) / 180;
    const n1 = applyMat3(finalChosen, [0, 0, 1]);
    const n2 = applyMat3(finalOpposite, [0, 0, 1]);
    const dot = Math.max(-1, Math.min(1, n1[0] * n2[0] + n1[1] * n2[1] + n1[2] * n2[2]));
    const coverDiffDeg = (Math.acos(dot) * 180) / Math.PI;

    return [
      { id: "eps", label: "Angle ε", value: epsRad.toFixed(3), unit: "rad" },
      { id: "comm", label: "‖ΔR‖/√2", value: commNorm.toFixed(6) },
      { id: "eps2", label: "ε²", value: (epsRad * epsRad).toFixed(6) },
      {
        id: "cover-angle",
        label: "Cover normal gap",
        value: coverDiffDeg.toFixed(2),
        unit: "°",
        tone: coverDiffDeg < 1 ? "ok" : "warn",
      },
    ];
  },

  challenges: [
    {
      id: "book-small-angle-scaling",
      kicker: "Concept Check · Why Infinitesimal Turns Rescue ω",
      question:
        "At ε = 10° (0.175 rad), reversing the order of two perpendicular turns leaves a matrix mismatch ‖ΔR‖/√2 ≈ 0.030. If you halve the turn angle to ε = 5°, how large does the order mismatch become?",
      mathLatex:
        "(\\mathsf{I} + \\varepsilon\\mathsf{A})(\\mathsf{I} + \\varepsilon\\mathsf{B}) - (\\mathsf{I} + \\varepsilon\\mathsf{B})(\\mathsf{I} + \\varepsilon\\mathsf{A}) = \\varepsilon^2(\\mathsf{A}\\mathsf{B} - \\mathsf{B}\\mathsf{A})",
      setupPatch: { pair: "xz", order: "ab", angleDeg: 5 },
      choices: [
        {
          id: "halves",
          text: "About 0.015 — it halves linearly with ε, so even dθ/dt fails to commute.",
        },
        {
          id: "quarters",
          text: "About 0.0076 — it drops by a factor of 4 (scaling as ε²), so dividing dθ by dt leaves zero order mismatch as dt → 0.",
        },
        {
          id: "vanishes",
          text: "Exactly zero for any angle below 15°, where sin ε = ε.",
        },
      ],
      correctId: "quarters",
      explanation:
        "In (I + εA)(I + εB) = I + ε(A + B) + ε²AB, the linear term ε(A + B) is symmetric in A and B. Reversing the order changes only the quadratic term ε²[A, B]. Halving ε divides the mismatch by 4, and in the limit dt → 0 the O(dt²) commutator vanishes upon dividing by dt.",
    },
  ],

  notes: [
    {
      heading: "Why Finite Rotation Angles Are Not a Vector",
      paragraphs: [
        "Every vector space obeys commutative addition u + v = v + u. Composing two 90° rotations in SO(3) corresponds to multiplying two orthogonal 3 × 3 matrices, and matrix multiplication is non-commutative.",
      ],
      equationLatex:
        "\\mathsf{R}_x(90^\\circ)\\mathsf{R}_z(90^\\circ) \\neq \\mathsf{R}_z(90^\\circ)\\mathsf{R}_x(90^\\circ)",
    },
    {
      heading: "Quadratic Commutator and Angular Velocity",
      paragraphs: [
        "For small rotation angles ε about two perpendicular axes, expanding R(ε) = I + ε J + ½ ε² J² cancels both the zeroth- and first-order terms in the difference R_a(ε) R_b(ε) − R_b(ε) R_a(ε), leaving an O(ε²) remainder.",
        "Over an infinitesimal time step dt, dθ = ω dt has commutator O(dt²), so the instantaneous angular velocity ω = dθ/dt behaves as a true vector.",
      ],
      equationLatex:
        "\\Vert \\mathsf{R}_a(\\varepsilon)\\mathsf{R}_b(\\varepsilon) - \\mathsf{R}_b(\\varepsilon)\\mathsf{R}_a(\\varepsilon) \\Vert_F / \\sqrt{2} = \\varepsilon^2 + \\mathcal{O}(\\varepsilon^4)",
    },
  ],
});
