import { polygonArea, stepPhase1D, type IntegratorKind } from "../../src/physics/integrators";
import { defineLab, type Scene2DItem, type SketchLayer, type ViewDescriptor } from "../../src/studio/types";

type LiouvilleParams = {
  centerTheta: number;
  centerP: number;
  patchRadius: number;
  integrator: string;
};

interface LiouvilleState {
  t: number;
  boundary: Array<readonly [number, number]>;
  /** Where on the starting circle each boundary point came from, in radians. */
  angles: ReadonlyArray<number>;
  steps: number;
  initialBoundary: Array<readonly [number, number]>;
  area0: number;
  areaHistory: Array<readonly [number, number]>;
}

const MASS = 1;
const G_OVER_L = 1;

function pendulumForce(theta: number): number {
  return -G_OVER_L * Math.sin(theta);
}

function pendulumEnergy(theta: number, p: number): number {
  return (p * p) / (2 * MASS) + G_OVER_L * (1 - Math.cos(theta));
}

/** Beyond this the ribbon is thinner than any screen can show. */
const T_END = 20;
/** Neighbouring boundary points are never further apart than this. */
const MAX_GAP = 0.08;

/**
 * Adds boundary points wherever the flow has pulled neighbours apart. Each new point starts on the
 * original circle and is carried through every step so far, so the outline stays the true image of the patch.
 */
function refineBoundary(
  boundary: ReadonlyArray<readonly [number, number]>,
  angles: ReadonlyArray<number>,
  carry: (angle: number) => readonly [number, number],
): { boundary: Array<readonly [number, number]>; angles: number[] } {
  const out: Array<readonly [number, number]> = [];
  const outAngles: number[] = [];
  const fill = (p: readonly [number, number], a: number, q: readonly [number, number], b: number, depth: number) => {
    if (depth === 0 || Math.hypot(q[0] - p[0], q[1] - p[1]) <= MAX_GAP) return;
    const mid = (a + b) / 2;
    const m = carry(mid);
    fill(p, a, m, mid, depth - 1);
    out.push(m);
    outAngles.push(mid);
    fill(m, mid, q, b, depth - 1);
  };
  boundary.forEach((p, i) => {
    const last = i === boundary.length - 1;
    out.push(p);
    outAngles.push(angles[i]!);
    fill(p, angles[i]!, boundary[last ? 0 : i + 1]!, last ? 2 * Math.PI : angles[i + 1]!, 12);
  });
  return { boundary: out, angles: outAngles };
}

/** The part of a polygon with lo <= θ <= hi. */
function clipToAngles(polygon: ReadonlyArray<readonly [number, number]>, lo: number, hi: number) {
  const cut = (pts: ReadonlyArray<readonly [number, number]>, wall: number, side: 1 | -1) =>
    pts.flatMap((b, i) => {
      const a = pts[(i + pts.length - 1) % pts.length]!;
      const [da, db] = [side * (a[0] - wall), side * (b[0] - wall)];
      const crossing = [wall, a[1] + ((b[1] - a[1]) * da) / (da - db)] as const;
      if (da >= 0 !== db >= 0) return db >= 0 ? [crossing, b] : [crossing];
      return db >= 0 ? [b] : [];
    });
  return cut(cut(polygon, lo, 1), hi, -1);
}

function makeCirclePatch(
  theta0: number,
  p0: number,
  radius: number,
  count = 56,
): Array<readonly [number, number]> {
  const pts: Array<readonly [number, number]> = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    pts.push([theta0 + radius * Math.cos(a), p0 + radius * Math.sin(a)]);
  }
  return pts;
}

function buildHeroSketch(): ReadonlyArray<SketchLayer> {
  const sepTop: Array<readonly [number, number]> = [];
  const sepBot: Array<readonly [number, number]> = [];
  for (let th = -Math.PI; th <= Math.PI + 0.01; th += 0.08) {
    const pSep = 2 * Math.cos(th / 2);
    sepTop.push([th, pSep]);
    sepBot.push([th, -pSep]);
  }
  let cloud = makeCirclePatch(-1.35, 1.35, 0.34, 48);
  for (let step = 0; step < 52; step++) {
    cloud = cloud.map(([q, p]) => stepPhase1D(q, p, 0.05, MASS, pendulumForce, "verlet"));
  }
  cloud.push(cloud[0]!);
  return [
    { role: "accent", points: sepTop },
    { role: "secondary", points: sepBot },
    { role: "primary", points: cloud },
  ];
}

export default defineLab<LiouvilleParams, LiouvilleState>({
  id: "liouville-phase-flow",
  kind: "exercise",
  unit: "Chapter 3 · Phase Space & Liouville's Theorem",
  title: "Phase-Space Flow, Separatrix & Liouville Area",
  subtitle:
    "Watch an ensemble of nonlinear pendulums shear into a thin filament near the hyperbolic saddle while testing exact symplectic area conservation.",
  tags: ["Phase Portrait", "Separatrix Shear", "Liouville Invariance"],
  sketch: buildHeroSketch,
  lenses: [
    { id: "area", label: "Phase Plane + Area Drift" },
    { id: "ensemble", label: "Phase Plane + Real Pendulums" },
  ],
  defaultParams: {
    centerTheta: -1.4,
    centerP: 1.45,
    patchRadius: 0.32,
    integrator: "verlet",
  },
  controls: [
    {
      kind: "segmented",
      key: "integrator",
      label: "Flow Integrator",
      options: [
        { value: "verlet", label: "Symplectic Verlet" },
        { value: "rk4", label: "RK4" },
        { value: "euler", label: "Forward Euler" },
      ],
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "centerTheta",
      label: "Initial Angle θ₀",
      unit: "rad",
      min: -2.4,
      max: 0.8,
      step: 0.05,
      digits: 2,
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "centerP",
      label: "Initial Momentum p₀",
      min: 0.0,
      max: 2.2,
      step: 0.05,
      digits: 2,
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "patchRadius",
      label: "Ensemble Patch Radius",
      min: 0.15,
      max: 0.55,
      step: 0.01,
      digits: 2,
      resetsSimulation: true,
    },
  ],
  presets: [
    {
      label: "Straddling the Separatrix (E ≈ 2)",
      patch: { centerTheta: -1.4, centerP: 1.45, patchRadius: 0.32, integrator: "verlet" },
    },
    {
      label: "Harmonic Bottom Well (Small θ)",
      patch: { centerTheta: -0.45, centerP: 0.0, patchRadius: 0.25, integrator: "verlet" },
    },
    {
      label: "Forward Euler Liouville Violation",
      patch: { centerTheta: -1.1, centerP: 0.8, patchRadius: 0.3, integrator: "euler" },
    },
  ],
  dt: 0.025,
  stepsPerFrame: 1,

  init(params) {
    const count = 256;
    const boundary = makeCirclePatch(params.centerTheta, params.centerP, params.patchRadius, count);
    const area0 = polygonArea(boundary);
    return {
      t: 0,
      boundary,
      angles: boundary.map((_, i) => (i / count) * Math.PI * 2),
      steps: 0,
      initialBoundary: boundary,
      area0,
      areaHistory: [[0, 1]],
    };
  },

  step(state, params, dt) {
    if (state.t >= T_END) return state;
    const kind = params.integrator as IntegratorKind;
    const advance = ([q, p]: readonly [number, number]) => stepPhase1D(q, p, dt, MASS, pendulumForce, kind);
    const steps = state.steps + 1;
    const { boundary: nextBoundary, angles } = refineBoundary(state.boundary.map(advance), state.angles, (a) => {
      let point: readonly [number, number] = [
        params.centerTheta + params.patchRadius * Math.cos(a),
        params.centerP + params.patchRadius * Math.sin(a),
      ];
      for (let i = 0; i < steps; i++) point = advance(point);
      return point;
    });
    const tNext = state.t + dt;
    const ratio = polygonArea(nextBoundary) / Math.max(1e-9, state.area0);
    const areaHistory =
      state.areaHistory.length > 900
        ? [...state.areaHistory.slice(state.areaHistory.length - 900), [tNext, ratio] as const]
        : [...state.areaHistory, [tNext, ratio] as const];

    return {
      ...state,
      t: tNext,
      boundary: nextBoundary,
      angles,
      steps,
      areaHistory,
    };
  },

  data: {
    note: "m = g = l = 1, so H = p^2/2 - cos(theta) up to a constant",
    columns: ["t (in units of sqrt(l/g))", "area / area at the start"],
    row: (s) => [s.t, polygonArea(s.boundary) / Math.max(1e-9, s.area0)],
  },

  views(state, _params, lens) {
    const sepUpper: Array<readonly [number, number]> = [];
    const sepLower: Array<readonly [number, number]> = [];
    for (let i = 0; i <= 80; i++) {
      const th = -Math.PI + (i / 80) * 2 * Math.PI;
      const pVal = 2 * Math.abs(Math.cos(th / 2));
      sepUpper.push([th, pVal]);
      sepLower.push([th, -pVal]);
    }

    // θ and θ + 2π are the same pendulum, so whatever goes over the top comes back in at the other side
    const turn = 2 * Math.PI;
    let [thMin, thMax] = [Infinity, -Infinity];
    for (const [th] of state.boundary) [thMin, thMax] = [Math.min(thMin, th), Math.max(thMax, th)];
    const patches: Scene2DItem[] = [];
    for (let k = Math.floor((thMin + Math.PI) / turn); k <= Math.floor((thMax + Math.PI) / turn); k++) {
      const points = clipToAngles(state.boundary, k * turn - Math.PI, k * turn + Math.PI);
      if (points.length > 2) {
        patches.push({ type: "polygon", points: points.map(([th, p]) => [th - k * turn, p] as const), tone: "primary" });
      }
    }

    const phaseView: ViewDescriptor = {
      kind: "scene2d",
      id: "phase-space",
      title: "Pendulum Phase Space (θ, p_θ)",
      caption: "Dashed curve: separatrix E = 2mgl. θ = π and θ = -π are the same position, so the ribbon leaves on one side and returns on the other",
      domain: { x: [-3.3, 3.3], y: [-2.9, 2.9] },
      axisLabels: { x: "θ (rad)", y: "p_θ" },
      items: [
        { type: "curve", points: sepUpper, tone: "force", style: "dashed", emphasis: "faint" },
        { type: "curve", points: sepLower, tone: "force", style: "dashed", emphasis: "faint" },
        {
          type: "curve",
          points: [...state.initialBoundary, state.initialBoundary[0]!],
          tone: "muted",
          style: "dashed",
          emphasis: "faint",
        },
        ...patches,
      ],
    };

    if (lens === "ensemble") {
      const pendulumItems: Scene2DItem[] = [{ type: "body", at: [0, 0], tone: "muted", size: "sm" }];
      for (let i = 0; i < state.boundary.length; i += Math.ceil(state.boundary.length / 16)) {
        const [th] = state.boundary[i]!;
        const bx = Math.sin(th);
        const by = -Math.cos(th);
        pendulumItems.push({ type: "curve", points: [[0, 0], [bx, by]], tone: "muted", emphasis: "faint" });
        pendulumItems.push({ type: "body", at: [bx, by], tone: "primary", size: "sm" });
      }
      return [
        phaseView,
        {
          kind: "scene2d",
          id: "real-pendulums",
          title: "Physical Ensemble (x = l sin θ, y = -l cos θ)",
          caption: "Boundary bobs diverging between libration and rotation",
          domain: { x: [-1.45, 1.45], y: [-1.45, 1.45] },
          axisLabels: { x: "x", y: "y" },
          items: pendulumItems,
        },
      ];
    }

    const tMax = Math.max(12, state.t + 1);
    return [
      phaseView,
      {
        kind: "plot2d",
        id: "area-trace",
        title: "Normalized Phase-Space Area A(t) / A(0)",
        caption: "Liouville's theorem demands A(t)/A(0) = 1.000. The run ends at t = 20",
        domain: { x: [Math.max(0, tMax - 14), tMax], y: [0.6, 2.2] },
        axisLabels: { x: "t", y: "A(t)/A₀" },
        horizontalRules: [{ y: 1, tone: "potential", style: "dashed" }],
        series: [{ label: "A(t)/A₀", points: state.areaHistory, tone: "primary" }],
      },
    ];
  },

  meters(state, params) {
    const areaNow = polygonArea(state.boundary);
    const ratio = areaNow / Math.max(1e-9, state.area0);
    const err = Math.abs(ratio - 1);
    let perim = 0;
    for (let i = 0; i < state.boundary.length; i++) {
      const a = state.boundary[i]!;
      const b = state.boundary[(i + 1) % state.boundary.length]!;
      perim += Math.hypot(b[0] - a[0], b[1] - a[1]);
    }
    const perim0 = 2 * Math.PI * params.patchRadius;
    const stretch = perim / Math.max(1e-6, perim0);
    const eCenter = pendulumEnergy(params.centerTheta, params.centerP);

    return [
      { id: "time", label: "Time t", value: state.t.toFixed(2), unit: "√(l/g)" },
      {
        id: "area-ratio",
        label: "Area Ratio A(t)/A₀",
        value: ratio.toFixed(4),
        tone: err < 0.015 ? "ok" : err < 0.08 ? "warn" : "err",
      },
      { id: "filament", label: "Boundary Stretch", value: stretch.toFixed(2), unit: "×" },
      { id: "ecenter", label: "Center Energy E₀", value: eCenter.toFixed(2), unit: "mgl" },
    ];
  },

  challenges: [
    {
      id: "liouville-shape-vs-area",
      kicker: "Prediction Gate 1 · Shape vs. Measure",
      question:
        "Place a circular patch of initial conditions straddling the separatrix (E ≈ 2mgl). As parts of the cloud librate and parts rotate over the top, the circle shears into a long, thin S-shaped ribbon. Does this violate Liouville's theorem?",
      mathLatex:
        "\\boldsymbol{\\nabla}_{(q,p)}\\!\\cdot(\\dot{q}, \\dot{p}) = \\frac{\\partial^2\\mathscr{H}}{\\partial q\\,\\partial p} - \\frac{\\partial^2\\mathscr{H}}{\\partial p\\,\\partial q} = 0",
      setupPatch: { centerTheta: -1.4, centerP: 1.45, patchRadius: 0.32, integrator: "verlet" },
      choices: [
        {
          id: "preserves",
          text: "No: the outline grows longer and longer, but the area inside it stays the same.",
        },
        {
          id: "violates",
          text: "Yes: stretching near the unstable point makes the area grow exponentially.",
        },
        {
          id: "harmonic-only",
          text: "Yes: the area is conserved only for small swings, not across the separatrix.",
        },
      ],
      correctId: "preserves",
      explanation:
        "Liouville's theorem holds for EVERY smooth Hamiltonian, however nonlinear! Near the hyperbolic saddle (±π, 0), expansion along the unstable manifold is compensated identically by contraction along the stable manifold, preserving area A(t)/A₀ = 1.",
    },
    {
      id: "liouville-jacobian-test",
      kicker: "Prediction Gate 2 · Numerical Symplecticity",
      question:
        "What is the exact 1-step Jacobian determinant det ∂(q_{n+1}, p_{n+1})/∂(q_n, p_n) for Forward Euler on a small-angle oscillator (ω = 1, step Δt)?",
      mathLatex: "q_{n+1} = q_n + p_n\\Delta t, \\qquad p_{n+1} = p_n - q_n\\Delta t",
      setupPatch: { centerTheta: -1.1, centerP: 0.8, patchRadius: 0.3, integrator: "euler" },
      choices: [
        { id: "one", text: "det J = 1 exactly, so only the phase of the motion goes wrong." },
        { id: "inflate", text: "det J = 1 + (Δt)², so the area grows at every step." },
        { id: "shrink", text: "det J = 1 − (Δt)², so the area shrinks at every step." },
      ],
      correctId: "inflate",
      explanation:
        "The linear map [[1, Δt], [-Δt, 1]] has determinant 1 + (Δt)² > 1. Every step multiplies phase-space area by 1 + (Δt)², producing an exponential violation of Liouville's theorem. For the full pendulum the factor is 1 + (Δt)² cos θ: the area grows while the bob is below the pivot, but shrinks while it is above. Either way it is not conserved.",
    },
  ],

  notes: [
    {
      heading: "Incompressibility of Hamiltonian Flow",
      paragraphs: [
        "Every point (θ, p_θ) specifies a complete dynamical state, so two trajectories can never intersect. Treating the ensemble as a 2D fluid with velocity v = (∂H/∂p, -∂H/∂q), its divergence vanishes identically for any potential V(q).",
      ],
      equationLatex:
        "\\frac{\\mathrm{d}A}{\\mathrm{d}t} = \\iint_{D(t)} \\left(\\frac{\\partial\\dot{q}}{\\partial q} + \\frac{\\partial\\dot{p}}{\\partial p}\\right)\\mathrm{d}q\\,\\mathrm{d}p = 0",
    },
    {
      heading: "Why Particle Accelerators & Integrators Care",
      paragraphs: [
        "Magnetic quadrupole lenses are conservative Hamiltonian systems: focusing a beam's spatial waist Δx down by 10× forces its transverse momentum spread Δp_x to grow by at least 10×. Numerically, symplectic integrators preserve this exact area invariant step-by-step.",
      ],
    },
  ],
});
