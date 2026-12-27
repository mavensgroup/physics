import { defineLab, type Scene2DItem, type SketchLayer, type ViewDescriptor } from "../../src/studio/types";

type RapidityParams = {
  pattern: string;
  secondBeta: number;
  direction: string;
  stepBeta: number;
  stages: number;
};

interface RapidityState {
  t: number;
  xLight: number;
  xRocket: number;
  xGalilean: number;
  activeStage: number;
  drops: ReadonlyArray<readonly [number, number]>;
}

interface StageRow {
  k: number;
  betaIter: number;
  betaTanh: number;
  betaGalilean: number;
  xi: number;
  gamma: number;
}

const STAGE_DURATION = 0.55; // seconds per booster stage ignition

function computeStages(q: RapidityParams): ReadonlyArray<StageRow> {
  const xi1 = 0.5 * Math.log((1 + q.stepBeta) / (1 - q.stepBeta));
  const rows: StageRow[] = [];
  let bIter = 0;
  for (let k = 0; k <= q.stages; k++) {
    if (k > 0) {
      bIter = (bIter + q.stepBeta) / (1 + bIter * q.stepBeta);
    }
    const xi = k * xi1;
    rows.push({
      k,
      betaIter: bIter,
      betaTanh: Math.tanh(xi),
      betaGalilean: k * q.stepBeta,
      xi,
      gamma: Math.cosh(xi),
    });
  }
  return rows;
}

type Velocity = readonly [number, number]; // in units of c

/** Velocity in the laboratory of something that moves at w, as seen from a rocket that moves at v (axes kept parallel). */
function addVelocity(v: Velocity, w: Velocity): Velocity {
  const v2 = v[0] * v[0] + v[1] * v[1];
  if (v2 < 1e-15) return w;
  const dot = v[0] * w[0] + v[1] * w[1];
  const shorter = Math.sqrt(1 - v2); // the part of w across v is slowed by time dilation
  const along = dot / v2;
  const part = (k: 0 | 1) => (v[k] + along * v[k] + shorter * (w[k] - along * v[k])) / (1 + dot);
  return [part(0), part(1)];
}

const speedOf = (v: Velocity) => Math.hypot(v[0], v[1]);

/** The two boosts of the last step, and the velocity after both of them in either order. */
function twoBoosts(q: RapidityParams) {
  const first: Velocity = [q.stepBeta, 0];
  const second: Velocity = q.direction === "sideways" ? [0, q.secondBeta] : [q.secondBeta, 0];
  return { first, second, firstThenSecond: addVelocity(first, second), secondThenFirst: addVelocity(second, first) };
}

const PAIR_BOOST_AT = 1.1; // seconds on screen before the second boost
const PAIR_CYCLE = 3.4;
const PAIR_C = 1.5; // scene units per second for light

/** Position of a rocket that flies at u1, and at u2 after its second boost. */
function pairPosition(u1: Velocity, u2: Velocity, t: number): readonly [number, number] {
  const a = PAIR_C * Math.min(t, PAIR_BOOST_AT);
  const b = PAIR_C * Math.max(0, t - PAIR_BOOST_AT);
  return [a * u1[0] + b * u2[0], a * u1[1] + b * u2[1]];
}

/** The part of a circle about the origin that lies in view, ending just below the x-axis, where its label has room. */
function quarterCircle(radius: number): ReadonlyArray<readonly [number, number]> {
  return Array.from({ length: 61 }, (_, i) => {
    const a = Math.PI / 2 + 0.2 - (i / 60) * (Math.PI / 2 + 0.32);
    return [radius * Math.cos(a), radius * Math.sin(a)] as const;
  });
}

function buildSketch(): ReadonlyArray<SketchLayer> {
  const tanhCurve: Array<readonly [number, number]> = [];
  const linCurve: Array<readonly [number, number]> = [];
  for (let i = 0; i <= 60; i++) {
    const u = (i / 60) * 2.6;
    tanhCurve.push([u, Math.tanh(u)]);
    if (u <= 1.25) linCurve.push([u, u]);
  }
  return [
    { role: "primary", points: tanhCurve },
    { role: "secondary", points: linCurve },
    {
      role: "accent",
      points: [
        [0, 1],
        [2.6, 1],
      ],
    },
  ];
}

export default defineLab<RapidityParams, RapidityState>({
  id: "rapidity-velocity-addition",
  kind: "demo",
  unit: "Chapter 6.3 · Minkowski Rotations & Rapidity",
  title: "Adding Velocities by Rapidity",
  subtitle:
    "Boost a rocket again and again beside a light pulse: its speed never reaches c, while its rapidity simply adds up. Then change the direction of a boost, and see what still holds.",
  tags: ["Velocity Addition", "Rapidity", "Hyperbolic Rotation", "Multi-Stage Rocket"],
  sketch: buildSketch,
  lenses: [
    { id: "race", label: "Race Against Light" },
    { id: "stages", label: "Speed and Rapidity" },
  ],
  steps: [
    {
      id: "two-boosts-probe",
      title: "1. Two Successive Boosts of 0.60 c",
      prose:
        "A ship moving at β_1 = 0.60 fires a second stage forward at 0.60 c relative to itself (N = 2). Watch the three tracks on the left: the Galilean ghost jumps to 1.20 c and overtakes the light pulse, whereas the relativistic rocket accelerates from 0.60 c to (0.60 + 0.60)/(1 + 0.36) = 15/17 ≈ 0.8824 c = tanh(2ξ_1), trailing behind light.",
      equationLatex:
        "\\beta_2 = \\frac{0.60 + 0.60}{1 + 0.60^2} = \\frac{15}{17} \\approx 0.8824 = \\tanh(2\\xi_1)",
      patch: { pattern: "equal", stepBeta: 0.6, stages: 2 },
    },
    {
      id: "three-stage-rocket",
      title: "2. Three-Stage Rocket Without Nested Fractions",
      prose:
        "Set N = 3 stages of β_1 = 0.65 each (ξ_1 = 0.775, close to Example 6.2). Instead of nesting velocity-addition fractions twice, multiply the rapidity by 3: ξ_3 = 2.326, giving β_3 = tanh(2.326) = 0.9811 and γ_3 = cosh(2.326) = 5.17 in one step.",
      equationLatex:
        "\\mathsf{\\Lambda}(\\xi_1)^3 = \\mathsf{\\Lambda}(3\\xi_1) \\implies \\beta_3 = \\tanh(3\\xi_1), \\quad \\gamma_3 = \\cosh(3\\xi_1)",
      patch: { pattern: "equal", stepBeta: 0.65, stages: 3 },
    },
    {
      id: "eight-boosts-ceiling",
      title: "3. Eight Boosts Crowd Against the Light Barrier",
      prose:
        "Push to N = 8 boosts of β_1 = 0.50 each. As each spent booster drops away on the middle track, the rocket climbs through 0.500 → 0.800 → 0.929 → 0.976 → 0.992 → 0.997 → 0.9991 → 0.9997 c without ever catching the top light pulse. On the right plot, the eight dots remain equally spaced along the horizontal ξ axis.",
      equationLatex:
        "\\xi_N = N\\,\\tanh^{-1}\\beta_1 \\to \\infty \\quad\\text{while}\\quad \\beta_N = \\tanh\\xi_N < 1",
      patch: { pattern: "equal", stepBeta: 0.5, stages: 8 },
    },
    {
      id: "low-speed-galilean-limit",
      title: "4. Low-Speed Limit: Where Galileo Works",
      prose:
        "Drop the stage boost to β_1 = 0.10 across N = 4 stages. Near the origin tanh ξ ≈ ξ − ⅓ξ³, so ξ_1 = 0.1003 ≈ β_1: four stages give β_4 = 0.381 vs. Galilean 0.400. Galilean velocity addition is simply the small-rapidity tangent line of tanh ξ.",
      equationLatex:
        "\\xi \\ll 1 \\implies \\beta = \\tanh(\\xi_1 + \\xi_2) \\approx \\xi_1 + \\xi_2 \\approx \\beta_1 + \\beta_2",
      patch: { pattern: "equal", stepBeta: 0.1, stages: 4 },
    },
    {
      id: "sideways-boost",
      title: "5. Turn the Second Boost Sideways: Now the Order Matters",
      prose:
        "Take two different boosts, 0.60 c and 0.80 c. Along one line their order makes no difference, because ξ_1 + ξ_2 = ξ_2 + ξ_1. Here the second one points sideways. Two rockets make the same two boosts in opposite orders: both end at 0.877 c, but they fly 19° apart. Boosts in different directions do not commute, just like the two turns of a book. Exercise 6.2, question 4, asks what the difference between the two orders is.",
      equationLatex:
        "\\gamma = \\gamma_1\\gamma_2 \\;\\text{ in both orders}, \\qquad \\left(\\beta_1,\\, \\frac{\\beta_2}{\\gamma_1}\\right) \\neq \\left(\\frac{\\beta_1}{\\gamma_2},\\, \\beta_2\\right)",
      lens: "race",
      patch: { pattern: "pair", stepBeta: 0.6, secondBeta: 0.8, direction: "sideways" },
    },
  ],
  defaultParams: {
    pattern: "equal",
    secondBeta: 0.8,
    direction: "sideways",
    stepBeta: 0.6,
    stages: 3,
  },
  controls: [
    {
      kind: "segmented",
      key: "pattern",
      label: "Boosts",
      options: [
        { value: "equal", label: "N equal stages" },
        { value: "pair", label: "Two, in both orders" },
      ],
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "stepBeta",
      label: "First boost β_1 (every stage, if equal)",
      min: 0.05,
      max: 0.95,
      step: 0.05,
      digits: 2,
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "stages",
      label: "Equal stages: number N",
      min: 1,
      max: 8,
      step: 1,
      digits: 0,
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "secondBeta",
      label: "Two boosts: second boost β_2",
      min: 0.05,
      max: 0.95,
      step: 0.05,
      digits: 2,
      resetsSimulation: true,
    },
    {
      kind: "segmented",
      key: "direction",
      label: "Two boosts: the second points",
      options: [
        { value: "sideways", label: "Sideways" },
        { value: "along", label: "Along the first" },
      ],
      resetsSimulation: true,
    },
  ],
  dt: 0.016,
  stepsPerFrame: 1,

  init() {
    return {
      t: 0,
      xLight: 0,
      xRocket: 0,
      xGalilean: 0,
      activeStage: 1,
      drops: [],
    };
  },

  step(s, q, dt) {
    const rows = computeStages(q);
    const totalCycle = q.pattern === "pair" ? PAIR_CYCLE : (q.stages + 2.2) * STAGE_DURATION;
    const t = s.t + dt;
    if (t >= totalCycle) {
      return {
        t: 0,
        xLight: 0,
        xRocket: 0,
        xGalilean: 0,
        activeStage: 1,
        drops: [],
      };
    }

    const stageNow = Math.min(q.stages, Math.floor(t / STAGE_DURATION) + 1);
    const row = rows[stageNow]!;
    const cScale = 1.65; // units/s so light crosses ~9 units over an 8-stage cycle
    const xLight = s.xLight + cScale * dt;
    const xRocket = s.xRocket + cScale * row.betaIter * dt;
    const xGalilean = s.xGalilean + cScale * row.betaGalilean * dt;

    let drops = s.drops;
    if (stageNow > s.activeStage) {
      drops = [...drops, [s.xRocket, stageNow] as const];
    }

    return {
      t,
      xLight,
      xRocket,
      xGalilean,
      activeStage: stageNow,
      drops,
    };
  },

  views(s, q, lens) {
    if (q.pattern === "pair") {
      const { first, second, firstThenSecond, secondThenFirst } = twoBoosts(q);
      const plane: ViewDescriptor = {
        kind: "scene2d",
        id: "velocity-plane",
        title: "Final Velocity in the Two Orders",
        caption: "The arc is the speed of light · Grey: Galilean sum β_1 + β_2, the same in both orders and often outside the arc",
        domain: { x: [-0.25, 2.05], y: [-0.25, 1.35] },
        axisLabels: { x: "β_x", y: "β_y" },
        items: [
          { type: "curve", points: quarterCircle(1), tone: "force", style: "dashed", label: "c" },
          { type: "vector", from: [0, 0], to: [first[0] + second[0], first[1] + second[1]], tone: "muted", style: "dashed", label: "Galileo" },
          { type: "vector", from: [0, 0], to: secondThenFirst, tone: "secondary", label: "2 then 1" },
          { type: "vector", from: [0, 0], to: firstThenSecond, tone: "primary", label: "1 then 2" },
        ],
      };
      if (lens === "stages") {
        const xi1 = Math.atanh(q.stepBeta);
        const xi2 = Math.atanh(q.secondBeta);
        return [
          {
            kind: "bars",
            id: "pair-rapidities",
            title: "Rapidity of Two Boosts",
            caption: "Along one line the total equals the sum · With a sideways boost it is smaller, but still the same in both orders",
            range: [0, 4],
            unit: "",
            bars: [
              { label: "First boost ξ_1", value: xi1, tone: "secondary" },
              { label: "Second boost ξ_2", value: xi2, tone: "secondary" },
              { label: "Sum ξ_1 + ξ_2", value: xi1 + xi2, tone: "reference" },
              { label: "Total, 1 then 2", value: Math.atanh(speedOf(firstThenSecond)), tone: "primary" },
              { label: "Total, 2 then 1", value: Math.atanh(speedOf(secondThenFirst)), tone: "primary" },
            ],
          },
          plane,
        ];
      }
      const kink1 = pairPosition(first, firstThenSecond, Math.min(s.t, PAIR_BOOST_AT));
      const kink2 = pairPosition(second, secondThenFirst, Math.min(s.t, PAIR_BOOST_AT));
      const now1 = pairPosition(first, firstThenSecond, s.t);
      const now2 = pairPosition(second, secondThenFirst, s.t);
      const reach = PAIR_C * PAIR_CYCLE;
      return [
        {
          kind: "scene2d",
          id: "pair-race",
          title: "Two Rockets, the Same Boosts, Opposite Orders",
          caption: "Seen from the laboratory · Each boost is given relative to the rocket itself · Dashed: flash of light sent at the start",
          domain: { x: [-0.8, reach + 0.3], y: [-0.8, reach + 0.3] },
          axisLabels: { x: "x (scaled)", y: "y (scaled)" },
          items: [
            { type: "curve", points: quarterCircle(PAIR_C * s.t), tone: "force", style: "dashed", label: "light" },
            { type: "curve", points: [[0, 0], kink2, now2], tone: "secondary", emphasis: "strong" },
            { type: "curve", points: [[0, 0], kink1, now1], tone: "primary", emphasis: "strong" },
            { type: "body", at: now2, tone: "secondary", size: "md", label: "2 then 1" },
            { type: "body", at: now1, tone: "primary", size: "md", label: "1 then 2" },
          ],
        },
        plane,
      ];
    }

    const rows = computeStages(q);
    const finalRow = rows[rows.length - 1]!;
    const liveRow = rows[Math.min(rows.length - 1, s.activeStage)]!;

    const xiMax = Math.max(3.5, finalRow.xi * 1.12);
    const tanhCurve: Array<readonly [number, number]> = [];
    const tangentLine: Array<readonly [number, number]> = [];
    for (let i = 0; i <= 100; i++) {
      const xi = (i / 100) * xiMax;
      tanhCurve.push([xi, Math.tanh(xi)]);
      if (xi <= 1.35) tangentLine.push([xi, xi]);
    }
    const markersRight = [
      ...rows.map((r) => ({ at: [r.xi, r.betaTanh] as const, tone: "potential" as const })),
      { at: [liveRow.xi, liveRow.betaTanh] as const, tone: "force" as const },
    ];

    const mapPlot: ViewDescriptor = {
      kind: "plot2d",
      id: "tanh-rapidity-map",
      title: "Hyperbolic Map β = tanh ξ",
      caption: "Stages k = 0 … N step evenly by ξ_1 along the horizontal axis while tanh ξ compresses β below 1",
      domain: { x: [0, xiMax], y: [0, 1.18] },
      axisLabels: { x: "Rapidity ξ = k ξ_1", y: "β = tanh ξ" },
      series: [
        { label: "Tangent β = ξ", points: tangentLine, tone: "muted", style: "dashed" },
        { label: "tanh ξ", points: tanhCurve, tone: "potential" },
      ],
      horizontalRules: [{ y: 1.0, tone: "force", style: "dashed", label: "c" }],
      markers: markersRight,
    };

    if (lens === "stages") {
      const relPts = rows.map((r) => [r.k, r.betaIter] as const);
      const galPts = rows.map((r) => [r.k, r.betaGalilean] as const);
      const yTop = Math.max(2.2, Math.min(8, finalRow.betaGalilean * 1.08));
      return [
        {
          kind: "plot2d",
          id: "speed-vs-stage",
          title: "Speed β_k After k Collinear Boosts",
          caption: "Solid: exact velocity addition (never reaches β = 1) · Dashed: Galilean sum k β_1",
          domain: { x: [0, 8.3], y: [0, yTop] },
          axisLabels: { x: "Boost stage k", y: "Speed β = v/c" },
          series: [
            { label: "Galilean k β_1", points: galPts, tone: "muted", style: "dashed" },
            { label: "Relativistic β_k", points: relPts, tone: "primary" },
          ],
          horizontalRules: [{ y: 1.0, tone: "force", style: "dashed", label: "c (β = 1)" }],
          markers: [
            ...rows.map((r) => ({ at: [r.k, r.betaIter] as const, tone: "primary" as const })),
            { at: [liveRow.k, liveRow.betaIter] as const, tone: "force" as const },
          ],
        },
        mapPlot,
      ];
    }

    // Live multi-stage race view (domain dynamically wide enough to keep light and rocket inside; Galilean ghost clipped/clamped cleanly)
    const spanX = Math.max(6.5, (q.stages + 2.3) * STAGE_DURATION * 1.65 + 1.0);
    const items: Scene2DItem[] = [
      { type: "curve", points: [[0, 2.2], [spanX - 0.3, 2.2]], tone: "muted", style: "dashed", emphasis: "faint" },
      { type: "curve", points: [[0, 0], [spanX - 0.3, 0]], tone: "muted", style: "dashed", emphasis: "faint" },
      { type: "curve", points: [[0, -2.2], [spanX - 0.3, -2.2]], tone: "muted", style: "dashed", emphasis: "faint" },
      // Vertical wave front line dropping from the light pulse to show the rocket never crosses x_light!
      {
        type: "curve",
        points: [
          [s.xLight, -2.8],
          [s.xLight, 2.8],
        ],
        tone: "force",
        style: "dashed",
        emphasis: "faint",
        label: "light front",
      },
      { type: "curve", points: [[0, 2.2], [s.xLight, 2.2]], tone: "potential" },
      { type: "curve", points: [[0, 0], [s.xRocket, 0]], tone: "primary", emphasis: "strong" },
      ...s.drops.map(([xd]) => ({
        type: "body" as const,
        at: [xd, 0] as const,
        tone: "secondary" as const,
        size: "sm" as const,
      })),
      { type: "body", at: [s.xLight, 2.2], tone: "potential", size: "md", label: "light (c)" },
      { type: "body", at: [s.xRocket, 0], tone: "primary", size: "lg", label: "rocket" },
    ];

    if (s.xGalilean <= spanX - 0.3) {
      items.push(
        { type: "curve", points: [[0, -2.2], [s.xGalilean, -2.2]], tone: "muted", style: "dashed" },
        { type: "body", at: [s.xGalilean, -2.2], tone: "muted", size: "md", label: "Galileo (kβ_1)" },
      );
    } else {
      items.push({ type: "curve", points: [[0, -2.2], [spanX - 0.3, -2.2]], tone: "muted", style: "dashed", label: "Galileo > c" });
    }

    return [
      {
        kind: "scene2d",
        id: "rocket-race",
        title: "Multi-Stage Relativistic Rocket vs. Light Front",
        caption: "Dots on the middle track mark stage ignitions k = 1 … N · The rocket approaches the light front without ever crossing it",
        domain: { x: [-0.4, spanX], y: [-3.4, 3.4] },
        axisLabels: { x: "Lab distance x (scaled)", y: "" },
        items,
      },
      mapPlot,
    ];
  },

  meters(s, q) {
    if (q.pattern === "pair") {
      const { firstThenSecond: a, secondThenFirst: b } = twoBoosts(q);
      const apart = Math.abs(Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
      return [
        { id: "speed-12", label: "Speed, 1 then 2", value: speedOf(a).toFixed(4), unit: "c" },
        { id: "speed-21", label: "Speed, 2 then 1", value: speedOf(b).toFixed(4), unit: "c" },
        { id: "xi-pair", label: "Total rapidity", value: Math.atanh(speedOf(a)).toFixed(4) },
        { id: "xi-sum", label: "Sum ξ_1 + ξ_2", value: (Math.atanh(q.stepBeta) + Math.atanh(q.secondBeta)).toFixed(4) },
        {
          id: "apart",
          label: "Angle between them",
          value: ((apart * 180) / Math.PI).toFixed(1),
          unit: "°",
          tone: apart < 1e-3 ? "ok" : "warn",
        },
      ];
    }
    const rows = computeStages(q);
    const live = rows[Math.min(rows.length - 1, s.activeStage)]!;
    const last = rows[rows.length - 1]!;
    const formulaDiff = Math.abs(last.betaIter - last.betaTanh);

    return [
      { id: "stage-now", label: "Active stage k", value: `${live.k} / ${q.stages}` },
      { id: "xi-tot", label: "Final rapidity ξ_N", value: last.xi.toFixed(4) },
      { id: "beta-iter", label: "β_N (addition law)", value: last.betaIter.toFixed(6) },
      { id: "beta-tanh", label: "tanh(N ξ_1)", value: last.betaTanh.toFixed(6) },
      {
        id: "diff",
        label: "|β_iter − tanh ξ_N|",
        value: formulaDiff.toExponential(1),
        tone: formulaDiff < 1e-12 ? "ok" : "warn",
      },
    ];
  },

  challenges: [
    {
      id: "rapidity-additivity",
      kicker: "Concept Check · Why Rapidities Add",
      question:
        "A single boost stage gives speed β_1 = tanh(0.775) = 0.65 c. After four identical collinear stages (each launched at 0.65 c relative to the previous stage), what are the total rapidity ξ_4 and Lorentz factor γ_4?",
      mathLatex:
        "\\mathsf{\\Lambda}(\\xi_2)\\mathsf{\\Lambda}(\\xi_1) = \\mathsf{\\Lambda}(\\xi_1 + \\xi_2), \\qquad \\beta = \\tanh\\xi, \\qquad \\gamma = \\cosh\\xi",
      setupPatch: { pattern: "equal", stepBeta: 0.65, stages: 4 },
      choices: [
        {
          id: "multiply-beta",
          text: "ξ_4 = tanh⁻¹(4 × 0.65), which has no value because 4 × 0.65 > 1.",
        },
        {
          id: "add-rapidity",
          text: "ξ_4 = 4 × 0.775 = 3.10, giving β_4 = tanh(3.10) ≈ 0.9960 and γ_4 = cosh(3.10) ≈ 11.1.",
        },
        {
          id: "add-gamma",
          text: "γ_4 = 4 cosh(0.775) ≈ 5.26, because Lorentz factors add linearly across stages.",
        },
      ],
      correctId: "add-rapidity",
      explanation:
        "Collinear Lorentz boosts are hyperbolic rotations in the (ct, x) plane, so their hyperbolic angles (rapidities) add: ξ_4 = 4 × 0.775 = 3.10. Taking tanh(3.10) = 0.9960 and cosh(3.10) = 11.1 avoids four nested algebra steps and guarantees β_4 < 1.",
    },
  ],

  notes: [
    {
      heading: "Lorentz Boosts as Hyperbolic Rotations",
      paragraphs: [
        "Just as Euclidean rotations preserve x² + y² via cos²θ + sin²θ = 1, Lorentz boosts preserve (ct)² − x² via cosh²ξ − sinh²ξ = 1 upon setting β = tanh ξ, γ = cosh ξ and γβ = sinh ξ.",
        "Multiplying two boost matrices along the same axis adds their rapidities: Λ(ξ_2) Λ(ξ_1) = Λ(ξ_1 + ξ_2). Applying tanh(ξ_1 + ξ_2) = (tanh ξ_1 + tanh ξ_2)/(1 + tanh ξ_1 tanh ξ_2) recovers Einstein's velocity-addition formula immediately.",
      ],
      equationLatex:
        "\\xi = \\tfrac{1}{2}\\ln\\!\\left(\\frac{1 + \\beta}{1 - \\beta}\\right), \\qquad \\beta_{12} = \\tanh(\\xi_1 + \\xi_2) = \\frac{\\beta_1 + \\beta_2}{1 + \\beta_1\\beta_2}",
    },
    {
      heading: "When the Boosts Point in Different Directions",
      paragraphs: [
        "Rapidities add only along one line. For two boosts at right angles, the Lorentz factors multiply: γ = γ_1 γ_2, or cosh ξ = cosh ξ_1 cosh ξ_2. This is Pythagoras' theorem in hyperbolic geometry, and for small ξ it becomes the ordinary one, ξ² = ξ_1² + ξ_2².",
        "The speed is the same in both orders, but the direction is not. The boost made second is slowed by the time dilation of the first, so each order turns the velocity towards the boost that was made first.",
      ],
      equationLatex:
        "\\cosh\\xi = \\cosh\\xi_1\\cosh\\xi_2 \\quad (\\text{at right angles}), \\qquad \\xi = \\xi_1 + \\xi_2 \\quad (\\text{along one line})",
    },
  ],
});
