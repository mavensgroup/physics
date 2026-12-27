import { defineLab, type Scene2DItem, type SketchLayer, type ViewDescriptor } from "../../src/studio/types";

type MinkowskiParams = {
  beta: number;
  xA: number;
  ctA: number;
  xB: number;
  ctB: number;
};

interface MinkowskiState {
  ctNow: number;
}

const SWEEP_MIN = -3.4;
const SWEEP_MAX = 3.4;

function boostEvent(x: number, ct: number, beta: number): readonly [number, number] {
  const g = 1 / Math.sqrt(1 - beta * beta);
  return [g * (x - beta * ct), g * (ct - beta * x)];
}

function intervalSquared(q: MinkowskiParams): number {
  const dx = q.xB - q.xA;
  const dct = q.ctB - q.ctA;
  return dct * dct - dx * dx;
}

function classifyInterval(ds2: number): { kind: string; tone: "ok" | "warn" | "neutral" } {
  if (Math.abs(ds2) < 1e-6) return { kind: "Lightlike (Δs² = 0, u = c)", tone: "warn" };
  if (ds2 > 0) return { kind: "Timelike (Δs² > 0, |u| < c)", tone: "ok" };
  return { kind: "Spacelike (Δs² < 0, needs |u| > c)", tone: "neutral" };
}

/** Branch of (ct - ct0)² - (x - x0)² = ds2 passing through (xTarget, ctTarget). */
function hyperbolaBranch(
  x0: number,
  ct0: number,
  ds2: number,
  xTarget: number,
  ctTarget: number,
  span: number,
): ReadonlyArray<readonly [number, number]> {
  if (Math.abs(ds2) < 1e-5) return [];
  const pts: Array<readonly [number, number]> = [];
  if (ds2 > 0) {
    const a = Math.sqrt(ds2);
    const sign = ctTarget >= ct0 ? 1 : -1;
    for (let i = -60; i <= 60; i++) {
      const dx = (i / 60) * span;
      pts.push([x0 + dx, ct0 + sign * Math.hypot(a, dx)]);
    }
  } else {
    const a = Math.sqrt(-ds2);
    const sign = xTarget >= x0 ? 1 : -1;
    for (let i = -60; i <= 60; i++) {
      const dct = (i / 60) * span;
      pts.push([x0 + sign * Math.hypot(a, dct), ct0 + dct]);
    }
  }
  return pts;
}

/** Shaded future and past timelike light-cone triangles clipped to y = ±bound around apex (x0, ct0). */
function lightConePolygons(x0: number, ct0: number, bound: number): Scene2DItem[] {
  const out: Scene2DItem[] = [];
  const hTop = bound - ct0;
  if (hTop > 0.05) {
    out.push({
      type: "polygon",
      points: [
        [x0, ct0],
        [x0 - hTop, bound],
        [x0 + hTop, bound],
      ],
      tone: "potential",
    });
  }
  const hBot = ct0 + bound;
  if (hBot > 0.05) {
    out.push({
      type: "polygon",
      points: [
        [x0, ct0],
        [x0 - hBot, -bound],
        [x0 + hBot, -bound],
      ],
      tone: "potential",
    });
  }
  return out;
}

function buildSketch(): ReadonlyArray<SketchLayer> {
  const hyp: Array<readonly [number, number]> = [];
  for (let i = -30; i <= 30; i++) {
    const u = (i / 30) * 1.1;
    hyp.push([u, Math.sqrt(0.45 + u * u)]);
  }
  return [
    {
      role: "secondary",
      points: [
        [-1.2, -1.2],
        [1.2, 1.2],
      ],
    },
    {
      role: "primary",
      points: [
        [0, 0],
        [0.48, 1.15],
      ],
    },
    { role: "accent", points: hyp },
  ];
}

export default defineLab<MinkowskiParams, MinkowskiState>({
  id: "minkowski-spacetime-diagram",
  kind: "demo",
  unit: "Chapter 6.1–6.2 · Minkowski Space",
  title: "The Minkowski Diagram, Light Cones and Causal Order",
  subtitle:
    "Boost β = v/c from −0.98 to +0.98 as the (x', ct') axes scissor toward the shaded 45° timelike cone, and watch moving simultaneity slices sweep across events A and B.",
  tags: ["Minkowski Diagram", "Timelike vs Spacelike", "Light Cone", "Causality & v > c"],
  sketch: buildSketch,
  lenses: [
    { id: "frames", label: "Two Frames · S and S'" },
    { id: "budget", label: "Invariant Interval · Δs²" },
  ],
  steps: [
    {
      id: "scissors-simultaneity",
      title: "1. Boosted Axes Close Like Scissors (Up to |β| = 0.98)",
      prose:
        "Shaded regions mark the timelike interior of Event A's 45° light cone (reachable at |u| < c). Events A = (0, 0) and B = (2.0, 0) are simultaneous in S. Boost S' to β = +0.60 (and drag up to 0.98): ct' tilts into the timelike cone while the simultaneity line x' tilts symmetrically outside it. Watch the sweeping S' 'now' line hit B before A.",
      equationLatex:
        "c\\Delta t' = \\gamma(\\Delta ct - \\beta\\,\\Delta x) = -\\gamma\\beta\\,\\Delta x < 0, \\qquad \\tan\\alpha = \\beta",
      patch: { beta: 0.6, xA: 0, ctA: 0, xB: 2.0, ctB: 0 },
    },
    {
      id: "spacelike-tachyon-reversal",
      title: "2. Spacelike Pair (Needs u > c): Why Faster-Than-Light Breaks Causality",
      prose:
        "Place B at (2.5, 1.0), outside A's shaded light cone (Δs² = −5.25 m² < 0). Reaching B from A would require a superluminal signal at u = Δx/Δt = 2.50 c > c. Watch the expanding 45° light flash from A miss B, and watch S' at β = 0.80 (> c/u = 0.40): the S' time slice sweeps across B BEFORE A (ct'_B = −1.67 m < 0) — a u > c signal would arrive before it was sent.",
      equationLatex:
        "u = \\frac{\\Delta x}{\\Delta t} = 2.5c > c \\;\\;(\\Delta s^2 < 0) \\implies \\Delta t' < 0 \\;\\text{for } \\beta > \\frac{c}{u} = 0.40",
      patch: { beta: 0.8, xA: 0, ctA: 0, xB: 2.5, ctB: 1.0 },
    },
    {
      id: "timelike-causal",
      title: "3. Timelike Pair (|u| < c): Causal Order Holds All the Way to β = 0.98",
      prose:
        "Move B inside A's future timelike cone at (2.0, 2.5), so a real particle moving at u = 0.80 c < c travels from A to B (Δs² = +2.25 m² > 0). Boost S' to β = 0.80 to ride right with that particle (Δx' = 0, proper time cΔτ = 1.50 m), then push β all the way to +0.98 or −0.98: B slides along the upper hyperbola and NEVER drops below ct'_A.",
      equationLatex:
        "\\Delta s^2 = c^2\\Delta\\tau^2 > 0 \\;(|u| < c) \\implies \\Delta t' > 0 \\;\\text{for every } |\\beta| < 1",
      patch: { beta: 0.8, xA: 0, ctA: 0, xB: 2.0, ctB: 2.5 },
    },
    {
      id: "lightlike-cone",
      title: "4. Lightlike Pair (u = c, Δs² = 0): The 45° Boundary",
      prose:
        "Place B right on the 45° light cone at (2.0, 2.0). Even at an extreme boost β = 0.92 (γ = 2.55), the scissoring ct' and x' axes squeeze tight around the 45° ray without ever crossing it, keeping Δx' = cΔt' in both frames.",
      equationLatex:
        "\\Delta s^2 = 0 \\quad\\Longrightarrow\\quad \\frac{\\Delta x'}{\\Delta t'} = c \\;\\text{for every } |\\beta| < 1",
      patch: { beta: 0.92, xA: 0, ctA: 0, xB: 2.0, ctB: 2.0 },
    },
  ],
  defaultParams: {
    beta: 0.6,
    xA: 0,
    ctA: 0,
    xB: 2.0,
    ctB: 1.0,
  },
  controls: [
    {
      kind: "slider",
      key: "beta",
      label: "Frame speed β = v/c",
      min: -0.98,
      max: 0.98,
      step: 0.02,
      digits: 2,
      resetsSimulation: false,
    },
    {
      kind: "slider",
      key: "xA",
      label: "Event A: x_A",
      unit: "m",
      min: -2.5,
      max: 2.5,
      step: 0.1,
      digits: 1,
      resetsSimulation: false,
    },
    {
      kind: "slider",
      key: "ctA",
      label: "Event A: ct_A",
      unit: "m",
      min: -2.5,
      max: 2.5,
      step: 0.1,
      digits: 1,
      resetsSimulation: false,
    },
    {
      kind: "slider",
      key: "xB",
      label: "Event B: x_B",
      unit: "m",
      min: -2.5,
      max: 2.5,
      step: 0.1,
      digits: 1,
      resetsSimulation: false,
    },
    {
      kind: "slider",
      key: "ctB",
      label: "Event B: ct_B",
      unit: "m",
      min: -2.5,
      max: 2.5,
      step: 0.1,
      digits: 1,
      resetsSimulation: false,
    },
  ],
  dt: 0.02,
  stepsPerFrame: 1,

  init() {
    return { ctNow: SWEEP_MIN };
  },

  step(s, _q, dt) {
    let next = s.ctNow + 1.35 * dt;
    if (next > SWEEP_MAX) next = SWEEP_MIN;
    return { ctNow: next };
  },

  views(s, q, lens) {
    const ds2 = intervalSquared(q);
    const [xAp, ctAp] = boostEvent(q.xA, q.ctA, q.beta);
    const [xBp, ctBp] = boostEvent(q.xB, q.ctB, q.beta);

    const boundS = 3.8;
    const axisLen = 3.55 / Math.hypot(1, q.beta);
    const hypS = hyperbolaBranch(q.xA, q.ctA, ds2, q.xB, q.ctB, 7.0);

    // Sweeping simultaneity slice of S' passing through S' observer event (β ctNow, ctNow) in S:
    // ct' = ctNow / γ, so in S the line of constant ct' is ct - β x = ctNow (1 - β²).
    const cIntercept = s.ctNow * (1 - q.beta * q.beta);
    const sweepSliceS: ReadonlyArray<readonly [number, number]> = [
      [-boundS, cIntercept + q.beta * -boundS],
      [boundS, cIntercept + q.beta * boundS],
    ];

    const liveItemsS: Scene2DItem[] = [];
    // Expanding light signals emitted from Event A once ctNow >= ctA
    if (s.ctNow >= q.ctA) {
      const rLight = s.ctNow - q.ctA;
      const xRight = q.xA + rLight;
      const xLeft = q.xA - rLight;
      if (Math.abs(xRight) <= boundS && Math.abs(s.ctNow) <= boundS) {
        liveItemsS.push({ type: "body", at: [xRight, s.ctNow], tone: "potential", size: "sm", label: "c" });
      }
      if (rLight > 0.08 && Math.abs(xLeft) <= boundS && Math.abs(s.ctNow) <= boundS) {
        liveItemsS.push({ type: "body", at: [xLeft, s.ctNow], tone: "potential", size: "sm" });
      }
    }

    // Signal / particle worldline dot moving along A -> B during [min(ctA, ctB), max(ctA, ctB)]
    const ctLo = Math.min(q.ctA, q.ctB);
    const ctHi = Math.max(q.ctA, q.ctB);
    if (ctHi - ctLo > 1e-3 && s.ctNow >= ctLo && s.ctNow <= ctHi) {
      const frac = (s.ctNow - q.ctA) / (q.ctB - q.ctA);
      const xSig = q.xA + frac * (q.xB - q.xA);
      if (Math.abs(xSig) <= boundS && Math.abs(s.ctNow) <= boundS) {
        liveItemsS.push({
          type: "body",
          at: [xSig, s.ctNow],
          tone: ds2 >= -1e-6 ? "primary" : "force",
          size: "sm",
        });
      }
    }

    // Observer S' riding up the ct' axis at x = β · ctNow
    const xObsSp = q.beta * s.ctNow;
    if (Math.abs(xObsSp) <= boundS && Math.abs(s.ctNow) <= boundS) {
      liveItemsS.push({ type: "body", at: [xObsSp, s.ctNow], tone: "reference", size: "sm", label: "S'" });
    }

    const sItems: Scene2DItem[] = [
      ...lightConePolygons(q.xA, q.ctA, boundS),
      {
        type: "curve",
        points: [
          [q.xA - 8, q.ctA - 8],
          [q.xA + 8, q.ctA + 8],
        ],
        tone: "potential",
        style: "dashed",
        label: "light cone (u = c)",
      },
      {
        type: "curve",
        points: [
          [q.xA - 8, q.ctA + 8],
          [q.xA + 8, q.ctA - 8],
        ],
        tone: "potential",
        style: "dashed",
      },
      ...(hypS.length > 0
        ? [{ type: "curve" as const, points: hypS, tone: "muted" as const, style: "dashed" as const, emphasis: "faint" as const }]
        : []),
      // Sweeping S horizontal "now" line and S' tilted "now" line
      {
        type: "curve",
        points: [
          [-boundS, s.ctNow],
          [boundS, s.ctNow],
        ],
        tone: "muted",
        style: "dashed",
        emphasis: "faint",
        label: "t = now",
      },
      {
        type: "curve",
        points: sweepSliceS,
        tone: "reference",
        style: "dashed",
        emphasis: "normal",
        label: "t' = now",
      },
      {
        type: "curve",
        points: [
          [-axisLen * q.beta, -axisLen],
          [axisLen * q.beta, axisLen],
        ],
        tone: "reference",
        emphasis: "faint",
      },
      {
        type: "curve",
        points: [
          [-axisLen, -axisLen * q.beta],
          [axisLen, axisLen * q.beta],
        ],
        tone: "reference",
        emphasis: "faint",
      },
      { type: "vector", from: [0, 0], to: [axisLen * q.beta, axisLen], tone: "reference", label: "ct'" },
      { type: "vector", from: [0, 0], to: [axisLen, axisLen * q.beta], tone: "reference", label: "x'" },
      {
        type: "vector",
        from: [q.xA, q.ctA],
        to: [q.xB, q.ctB],
        tone: ds2 >= -1e-6 ? "primary" : "force",
        ...(ds2 >= -1e-6 ? ({ style: "solid" } as const) : ({ style: "dashed" } as const)),
      },
      ...liveItemsS,
      { type: "body", at: [q.xA, q.ctA], tone: "secondary", size: "md", label: "A" },
      { type: "body", at: [q.xB, q.ctB], tone: "primary", size: "md", label: "B" },
    ];

    const labView: ViewDescriptor = {
      kind: "scene2d",
      id: "minkowski-s",
      title: "Spacetime Diagram in Frame S (x, ct)",
      caption: "Shaded cone: timelike region (|u| < c) around A · Sweeping dashed line t' = now shows event order in S'",
      domain: { x: [-boundS, boundS], y: [-boundS, boundS] },
      axisLabels: { x: "x (m)", y: "ct (m)" },
      items: sItems,
    };

    if (lens === "budget") {
      const dx = q.xB - q.xA;
      const dct = q.ctB - q.ctA;
      const dxp = xBp - xAp;
      const dctp = ctBp - ctAp;
      const maxBar = Math.max(40, Math.ceil(Math.max(dctp * dctp, dxp * dxp) * 1.1));
      return [
        labView,
        {
          kind: "bars",
          id: "interval-bars",
          title: "Frame Coordinates vs. Invariant Interval",
          caption: "(cΔt')² and (Δx')² blow up as |β| → 1, yet their difference Δs² stays strictly invariant",
          range: [-maxBar, maxBar],
          unit: "m²",
          bars: [
            { label: "In S: (cΔt)²", value: dct * dct, tone: "secondary" },
            { label: "In S: −(Δx)²", value: -dx * dx, tone: "force" },
            { label: "In S': (cΔt')²", value: dctp * dctp, tone: "secondary" },
            { label: "In S': −(Δx')²", value: -dxp * dxp, tone: "force" },
            {
              label: "Invariant Δs² = (cΔt')² − (Δx')²",
              value: dctp * dctp - dxp * dxp,
              detail: "Positive inside the timelike cone, zero on the cone, negative in the spacelike wedge",
              tone: "potential",
            },
          ],
        },
      ];
    }

    // Dynamic zoom in S' so A and B stay well framed whether β = 0 (span 4.5) or |β| = 0.98 (γ = 5.03, span up to 26).
    const maxCoordP = Math.max(Math.abs(xAp), Math.abs(ctAp), Math.abs(xBp), Math.abs(ctBp));
    const boundSp = Math.max(4.5, Math.ceil(maxCoordP + 1.4));
    const hypSp = hyperbolaBranch(xAp, ctAp, ds2, xBp, ctBp, boundSp * 1.8);
    const gamma = 1 / Math.sqrt(1 - q.beta * q.beta);
    const ctNowPrime = s.ctNow / gamma;

    const spItems: Scene2DItem[] = [
      ...lightConePolygons(xAp, ctAp, boundSp),
      {
        type: "curve",
        points: [
          [xAp - boundSp * 2, ctAp - boundSp * 2],
          [xAp + boundSp * 2, ctAp + boundSp * 2],
        ],
        tone: "potential",
        style: "dashed",
        label: "light cone",
      },
      {
        type: "curve",
        points: [
          [xAp - boundSp * 2, ctAp + boundSp * 2],
          [xAp + boundSp * 2, ctAp - boundSp * 2],
        ],
        tone: "potential",
        style: "dashed",
      },
      ...(hypSp.length > 0
        ? [{ type: "curve" as const, points: hypSp, tone: "muted" as const, style: "dashed" as const, emphasis: "faint" as const }]
        : []),
      ...(Math.abs(ctNowPrime) <= boundSp
        ? [
            {
              type: "curve" as const,
              points: [
                [-boundSp, ctNowPrime],
                [boundSp, ctNowPrime],
              ] as const,
              tone: "reference" as const,
              style: "dashed" as const,
              label: "t' = now",
            },
          ]
        : []),
      {
        type: "vector",
        from: [xAp, ctAp],
        to: [xBp, ctBp],
        tone: ds2 >= -1e-6 ? "primary" : "force",
        ...(ds2 >= -1e-6 ? ({ style: "solid" } as const) : ({ style: "dashed" } as const)),
      },
      { type: "body", at: [xAp, ctAp], tone: "secondary", size: "md", label: "A" },
      { type: "body", at: [xBp, ctBp], tone: "primary", size: "md", label: "B" },
    ];

    return [
      labView,
      {
        kind: "scene2d",
        id: "minkowski-sprime",
        title: "Same Two Events in Frame S' (x', ct')",
        caption: "In S' the axes are orthogonal, light still travels at 45°, and t' = now is horizontal",
        domain: { x: [-boundSp, boundSp], y: [-boundSp, boundSp] },
        axisLabels: { x: "x' (m)", y: "ct' (m)" },
        items: spItems,
      },
    ];
  },

  meters(_s, q) {
    const [xAp, ctAp] = boostEvent(q.xA, q.ctA, q.beta);
    const [xBp, ctBp] = boostEvent(q.xB, q.ctB, q.beta);
    const dx = q.xB - q.xA;
    const dct = q.ctB - q.ctA;
    const dxp = xBp - xAp;
    const dctp = ctBp - ctAp;
    const ds2Prime = dctp * dctp - dxp * dxp;
    const cls = classifyInterval(ds2Prime);

    const reqSpeed =
      Math.abs(dct) < 1e-6
        ? Math.abs(dx) < 1e-6
          ? "0.00"
          : "∞ (> c)"
        : `${Math.abs(dx / dct).toFixed(2)}`;
    const reqUnit = reqSpeed.includes("∞") ? "" : "c";

    const orderS = Math.abs(dct) < 1e-6 ? "A & B simultaneous" : dct > 0 ? "A before B" : "B before A";
    const orderSp = Math.abs(dctp) < 1e-3 ? "A & B simultaneous" : dctp > 0 ? "A before B" : "B before A";

    return [
      { id: "dxp", label: "Δx', cΔt'", value: `${dxp.toFixed(2)}, ${dctp.toFixed(2)}`, unit: "m" },
      { id: "ds2", label: "Invariant Δs²", value: ds2Prime.toFixed(2), unit: "m²", tone: cls.tone },
      {
        id: "ureq",
        label: "Signal speed |Δx/cΔt|",
        value: reqSpeed,
        unit: reqUnit,
        tone: ds2Prime >= -1e-6 ? "ok" : "warn",
      },
      { id: "kind", label: "Region", value: cls.kind, tone: cls.tone },
      {
        id: "order",
        label: "Order in S'",
        value: orderSp,
        tone: orderSp !== orderS ? "warn" : "neutral",
      },
    ];
  },

  challenges: [
    {
      id: "minkowski-causal-order",
      kicker: "Concept Check · Timelike Cone vs. Faster-Than-Light Signals",
      question:
        "In frame S, event A is at (0, 0) and event B is at x_B = 1.8 m, ct_B = 2.0 m (inside the shaded timelike cone, |Δx/cΔt| = 0.90 c < c). What happens as you boost S' past β = 0.90 all the way to β = 0.98?",
      mathLatex:
        "\\Delta s^2 = (c\\Delta t)^2 - (\\Delta x)^2 = 2.0^2 - 1.8^2 = +0.76\\,\\text{m}^2 > 0",
      setupPatch: { beta: 0.9, xA: 0, ctA: 0, xB: 1.8, ctB: 2.0 },
      choices: [
        {
          id: "flip-above-090",
          text: "For β > 0.90, event B drops below ct'_A and happens before A.",
        },
        {
          id: "same-place-never-flip",
          text: "At β = 0.90 both events occur at the same place (Δx' = 0); for β > 0.90 only the spatial sign Δx' < 0 flips, while Δt' stays strictly positive — only spacelike pairs (|Δx/cΔt| > c) can reverse time order.",
        },
        {
          id: "simultaneous-at-090",
          text: "At β = 0.90 the two events become simultaneous (cΔt' = 0).",
        },
      ],
      correctId: "same-place-never-flip",
      explanation:
        "Because B lies inside A's future light cone (Δs² = +0.76 m² > 0), an observer at β = 1.8/2.0 = 0.90 visits both events in person (Δx' = 0, cΔt' = √0.76 = 0.87 m). Boosting faster to β = 0.98 merely makes B happen behind that observer (Δx' < 0), never earlier (cΔt' > 0 always). Reversing Δt' requires cΔt' = γ(cΔt − βΔx) < 0, which happens for |β| < 1 only when |Δx| > c|Δt| (spacelike, u > c).",
    },
  ],

  notes: [
    {
      heading: "Why Boosted Axes Close Like Scissors Around 45°",
      paragraphs: [
        "In a Minkowski diagram, the ct' axis is the observer's worldline x' = 0 (x = β ct, tilted inside the timelike cone by tan α = β < 1) and the x' axis is the line of events simultaneous in S', t' = 0 (ct = β x, tilted symmetrically in the spacelike wedge).",
        "As |β| approaches 1, both axes close toward the 45° light ray without ever crossing it, because no inertial frame can reach or exceed c (γ = 1/√(1 − β²) diverges at |β| = 1).",
      ],
      equationLatex:
        "\\begin{pmatrix} ct' \\\\ x' \\end{pmatrix} = \\gamma\\begin{pmatrix} 1 & -\\beta \\\\ -\\beta & 1 \\end{pmatrix}\\begin{pmatrix} ct \\\\ x \\end{pmatrix}, \\qquad \\tan\\alpha = \\beta \\in (-1, 1)",
    },
    {
      heading: "Timelike Causality and Why Signals Cannot Travel at u > c",
      paragraphs: [
        "Every Lorentz boost preserves Δs² = (cΔt)² − (Δx)². Inside the shaded light cone (Δs² > 0, signal speed |Δx/Δt| < c), every subluminal observer measures the same sign of Δt': cause precedes effect universally.",
        "Outside the light cone (Δs² < 0), joining A to B would require a superluminal signal u = Δx/Δt > c. Any inertial observer with β > c/u < 1 then sees Δt' < 0 — the signal arriving at B before leaving A.",
      ],
      equationLatex:
        "\\Delta s^2 = (c\\Delta t')^2 - (\\Delta x')^2 = (c\\Delta t)^2 - (\\Delta x)^2",
    },
  ],
});
