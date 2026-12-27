import { applyMat3, cross3, norm3, type Mat3, type Vec3 } from "../../src/physics/linalg3d";
import { defineLab, type Scene3DItem, type SketchLayer, type ViewDescriptor } from "../../src/studio/types";

type RacketParams = {
  axis: string;
  i1: number;
  i2: number;
  i3: number;
  wobble: number;
};

interface RacketState {
  t: number;
  omega: Vec3;
  turn: Mat3;
  t0: number;
  lMag0: number;
  polhode: ReadonlyArray<Vec3>;
  omegaSeries1: ReadonlyArray<readonly [number, number]>;
  omegaSeries2: ReadonlyArray<readonly [number, number]>;
  omegaSeries3: ReadonlyArray<readonly [number, number]>;
}

const MAIN_SPIN = 3.0;

function eulerDeriv(w: Vec3, i1: number, i2: number, i3: number): Vec3 {
  return [
    ((i2 - i3) / i1) * w[1] * w[2],
    ((i3 - i1) / i2) * w[2] * w[0],
    ((i1 - i2) / i3) * w[0] * w[1],
  ];
}

/** Time derivative dB/dt = B · [ω]_× where columns of B are the space components of body axes (e_1, e_2, e_3). */
function turnDeriv(b: Mat3, w: Vec3): Mat3 {
  const col = (j: 0 | 1 | 2): Vec3 => [b[0][j], b[1][j], b[2][j]];
  const e1 = col(0);
  const e2 = col(1);
  const e3 = col(2);
  const d1: Vec3 = [
    w[2] * e2[0] - w[1] * e3[0],
    w[2] * e2[1] - w[1] * e3[1],
    w[2] * e2[2] - w[1] * e3[2],
  ];
  const d2: Vec3 = [
    w[0] * e3[0] - w[2] * e1[0],
    w[0] * e3[1] - w[2] * e1[1],
    w[0] * e3[2] - w[2] * e1[2],
  ];
  const d3: Vec3 = [
    w[1] * e1[0] - w[0] * e2[0],
    w[1] * e1[1] - w[0] * e2[1],
    w[1] * e1[2] - w[0] * e2[2],
  ];
  return [
    [d1[0], d2[0], d3[0]],
    [d1[1], d2[1], d3[1]],
    [d1[2], d2[2], d3[2]],
  ];
}

function addVec(a: Vec3, b: Vec3, k = 1): Vec3 {
  return [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
}

function addMat(a: Mat3, b: Mat3, k = 1): Mat3 {
  return [
    [a[0][0] + k * b[0][0], a[0][1] + k * b[0][1], a[0][2] + k * b[0][2]],
    [a[1][0] + k * b[1][0], a[1][1] + k * b[1][1], a[1][2] + k * b[1][2]],
    [a[2][0] + k * b[2][0], a[2][1] + k * b[2][1], a[2][2] + k * b[2][2]],
  ];
}

/** Orthonormal attitude matrix B(0) placing the conserved angular momentum L along space +Z. */
function alignMomentumWithZ(lBody: Vec3): Mat3 {
  const lLen = Math.max(1e-9, norm3(lBody));
  const zRow: Vec3 = [lBody[0] / lLen, lBody[1] / lLen, lBody[2] / lLen];
  const trial: Vec3 = Math.abs(zRow[0]) < 0.85 ? [1, 0, 0] : [0, 1, 0];
  const rawY = cross3(zRow, trial);
  const yLen = Math.max(1e-9, norm3(rawY));
  const yRow: Vec3 = [rawY[0] / yLen, rawY[1] / yLen, rawY[2] / yLen];
  const xRow = cross3(yRow, zRow);
  return [xRow, yRow, zRow];
}

function kineticEnergy(w: Vec3, q: RacketParams): number {
  return 0.5 * (q.i1 * w[0] * w[0] + q.i2 * w[1] * w[1] + q.i3 * w[2] * w[2]);
}

function angularMomentumBody(w: Vec3, q: RacketParams): Vec3 {
  return [q.i1 * w[0], q.i2 * w[1], q.i3 * w[2]];
}

function buildSketch(): ReadonlyArray<SketchLayer> {
  const sphere: Array<readonly [number, number]> = [];
  const sepA: Array<readonly [number, number]> = [];
  const sepB: Array<readonly [number, number]> = [];
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    sphere.push([Math.cos(a), Math.sin(a)]);
    const t = (i / 96 - 0.5) * Math.PI;
    sepA.push([Math.sin(t), 0.72 * Math.sin(2 * t)]);
    sepB.push([Math.sin(t), -0.72 * Math.sin(2 * t)]);
  }
  return [
    { role: "secondary", points: sphere },
    { role: "accent", points: sepA },
    { role: "primary", points: sepB },
  ];
}

export default defineLab<RacketParams, RacketState>({
  id: "tennis-racket-instability",
  kind: "exercise",
  unit: "Chapter 4.5 · Asymmetric Top",
  title: "The Tennis-Racket Instability and Poinsot's Ellipsoid",
  subtitle:
    "Spin an asymmetric rigid body (I_1 < I_2 < I_3) with no torque on it, and compare its 3D tumble in space with the path of L on the body-frame energy ellipsoid.",
  tags: ["Intermediate-Axis Theorem", "Euler Equations", "Poinsot Ellipsoid"],
  sketch: buildSketch,
  lenses: [
    { id: "poinsot", label: "Body Frame · Energy Ellipsoid" },
    { id: "rates", label: "Body Spin · ω_1, ω_2, ω_3" },
  ],
  defaultParams: {
    axis: "2",
    i1: 1.6,
    i2: 2.6,
    i3: 3.4,
    wobble: 0.15,
  },
  controls: [
    {
      kind: "segmented",
      key: "axis",
      label: "Starting Spin Axis",
      options: [
        { value: "1", label: "Axis 1 (min I_1)" },
        { value: "2", label: "Axis 2 (mid I_2)" },
        { value: "3", label: "Axis 3 (max I_3)" },
      ],
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "i1",
      label: "Smallest moment I_1",
      unit: "kg·m²",
      min: 1.4,
      max: 2.0,
      step: 0.1,
      digits: 1,
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "i2",
      label: "Intermediate moment I_2",
      unit: "kg·m²",
      min: 2.2,
      max: 3.0,
      step: 0.1,
      digits: 1,
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "i3",
      label: "Largest moment I_3",
      unit: "kg·m²",
      min: 3.2,
      max: 3.6,
      step: 0.1,
      digits: 1,
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "wobble",
      label: "Starting wobble ε",
      unit: "rad/s",
      min: 0.05,
      max: 0.5,
      step: 0.05,
      digits: 2,
      resetsSimulation: true,
    },
  ],
  presets: [
    { label: "Intermediate axis 2 (flips 180°)", patch: { axis: "2", i1: 1.6, i2: 2.6, i3: 3.4, wobble: 0.15 } },
    { label: "Smallest axis 1 (stable ring)", patch: { axis: "1", i1: 1.6, i2: 2.6, i3: 3.4, wobble: 0.25 } },
    { label: "Largest axis 3 (stable ring)", patch: { axis: "3", i1: 1.6, i2: 2.6, i3: 3.4, wobble: 0.25 } },
    { label: "Thin flat racket (I_1 + I_2 = I_3)", patch: { axis: "2", i1: 1.4, i2: 2.2, i3: 3.6, wobble: 0.15 } },
  ],
  dt: 0.004,
  stepsPerFrame: 5,

  init(q) {
    const omega: Vec3 =
      q.axis === "1"
        ? [MAIN_SPIN, q.wobble, 0]
        : q.axis === "3"
          ? [0, q.wobble, MAIN_SPIN]
          : [q.wobble, MAIN_SPIN, 0];
    const lBody = angularMomentumBody(omega, q);
    const turn = alignMomentumWithZ(lBody);
    const t0 = kineticEnergy(omega, q);
    const lMag0 = norm3(lBody);
    const scaleL = 1.15 / Math.sqrt(Math.max(1e-9, 2 * q.i3 * t0));
    const lScaled: Vec3 = [lBody[0] * scaleL, lBody[1] * scaleL, lBody[2] * scaleL];
    return {
      t: 0,
      omega,
      turn,
      t0,
      lMag0,
      polhode: [lScaled],
      omegaSeries1: [[0, omega[0]]],
      omegaSeries2: [[0, omega[1]]],
      omegaSeries3: [[0, omega[2]]],
    };
  },

  step(s, q, dt) {
    const w0 = s.omega;
    const b0 = s.turn;

    const kw1 = eulerDeriv(w0, q.i1, q.i2, q.i3);
    const kb1 = turnDeriv(b0, w0);

    const w1 = addVec(w0, kw1, 0.5 * dt);
    const b1 = addMat(b0, kb1, 0.5 * dt);
    const kw2 = eulerDeriv(w1, q.i1, q.i2, q.i3);
    const kb2 = turnDeriv(b1, w1);

    const w2 = addVec(w0, kw2, 0.5 * dt);
    const b2 = addMat(b0, kb2, 0.5 * dt);
    const kw3 = eulerDeriv(w2, q.i1, q.i2, q.i3);
    const kb3 = turnDeriv(b2, w2);

    const w3 = addVec(w0, kw3, dt);
    const b3 = addMat(b0, kb3, dt);
    const kw4 = eulerDeriv(w3, q.i1, q.i2, q.i3);
    const kb4 = turnDeriv(b3, w3);

    const omega: Vec3 = [
      w0[0] + (dt / 6) * (kw1[0] + 2 * kw2[0] + 2 * kw3[0] + kw4[0]),
      w0[1] + (dt / 6) * (kw1[1] + 2 * kw2[1] + 2 * kw3[1] + kw4[1]),
      w0[2] + (dt / 6) * (kw1[2] + 2 * kw2[2] + 2 * kw3[2] + kw4[2]),
    ];
    const turn: Mat3 = [
      [
        b0[0][0] + (dt / 6) * (kb1[0][0] + 2 * kb2[0][0] + 2 * kb3[0][0] + kb4[0][0]),
        b0[0][1] + (dt / 6) * (kb1[0][1] + 2 * kb2[0][1] + 2 * kb3[0][1] + kb4[0][1]),
        b0[0][2] + (dt / 6) * (kb1[0][2] + 2 * kb2[0][2] + 2 * kb3[0][2] + kb4[0][2]),
      ],
      [
        b0[1][0] + (dt / 6) * (kb1[1][0] + 2 * kb2[1][0] + 2 * kb3[1][0] + kb4[1][0]),
        b0[1][1] + (dt / 6) * (kb1[1][1] + 2 * kb2[1][1] + 2 * kb3[1][1] + kb4[1][1]),
        b0[1][2] + (dt / 6) * (kb1[1][2] + 2 * kb2[1][2] + 2 * kb3[1][2] + kb4[1][2]),
      ],
      [
        b0[2][0] + (dt / 6) * (kb1[2][0] + 2 * kb2[2][0] + 2 * kb3[2][0] + kb4[2][0]),
        b0[2][1] + (dt / 6) * (kb1[2][1] + 2 * kb2[2][1] + 2 * kb3[2][1] + kb4[2][1]),
        b0[2][2] + (dt / 6) * (kb1[2][2] + 2 * kb2[2][2] + 2 * kb3[2][2] + kb4[2][2]),
      ],
    ];

    const t = s.t + dt;
    const lBody = angularMomentumBody(omega, q);
    const scaleL = 1.15 / Math.sqrt(Math.max(1e-9, 2 * q.i3 * s.t0));
    const lScaled: Vec3 = [lBody[0] * scaleL, lBody[1] * scaleL, lBody[2] * scaleL];

    const cap = 1600;
    const polhode = s.polhode.length >= cap ? [...s.polhode.slice(s.polhode.length - cap + 1), lScaled] : [...s.polhode, lScaled];
    const pushPt = (arr: ReadonlyArray<readonly [number, number]>, val: number) =>
      arr.length >= cap ? [...arr.slice(arr.length - cap + 1), [t, val] as const] : [...arr, [t, val] as const];

    return {
      ...s,
      t,
      omega,
      turn,
      polhode,
      omegaSeries1: pushPt(s.omegaSeries1, omega[0]),
      omegaSeries2: pushPt(s.omegaSeries2, omega[1]),
      omegaSeries3: pushPt(s.omegaSeries3, omega[2]),
    };
  },

  views(s, q, lens) {
    // Reconstruct physical half-lengths (a > b >= c >= 0) of a uniform block from (I_1, I_2, I_3).
    const rawA = Math.sqrt(Math.max(0.02, q.i2 + q.i3 - q.i1));
    const rawB = Math.sqrt(Math.max(0.02, q.i1 + q.i3 - q.i2));
    const rawC = Math.sqrt(Math.max(0.005, q.i1 + q.i2 - q.i3));
    const normDim = 0.85 / rawA;
    const a = rawA * normDim;
    const b = rawB * normDim;
    const c = Math.max(0.06, rawC * normDim);

    const rawCorners: ReadonlyArray<Vec3> = [
      [-a, -b, -c],
      [a, -b, -c],
      [a, b, -c],
      [-a, b, -c],
      [-a, -b, c],
      [a, -b, c],
      [a, b, c],
      [-a, b, c],
    ];
    const corners: Vec3[] = rawCorners.map((pt) => applyMat3(s.turn, pt));

    const bottomLoop: Vec3[] = [corners[0]!, corners[1]!, corners[2]!, corners[3]!, corners[0]!];
    const topLoop: Vec3[] = [corners[4]!, corners[5]!, corners[6]!, corners[7]!, corners[4]!];
    const pillars: Scene3DItem[] = [0, 1, 2, 3].map((k) => ({
      type: "curve3d",
      points: [corners[k]!, corners[k + 4]!],
      tone: "neutral",
      emphasis: "normal",
    }));

    const lSpace = applyMat3(s.turn, angularMomentumBody(s.omega, q));
    const lDir = norm3(lSpace) > 1e-9 ? (lSpace.map((x) => (x / norm3(lSpace)) * 1.25) as unknown as Vec3) : ([0, 0, 1.25] as const);
    const wSpace = applyMat3(s.turn, s.omega);
    const wDir = norm3(wSpace) > 1e-9 ? (wSpace.map((x) => (x / norm3(wSpace)) * 1.12) as unknown as Vec3) : ([0, 0, 1.12] as const);

    const bodyView: ViewDescriptor = {
      kind: "scene3d",
      id: "tumbling-body",
      title: "Tumbling Rigid Body in Space",
      caption: "Main spin Ω_0 = 3.0 rad/s · L stands fixed along space Z while the body frame (e_1, e_2, e_3) turns",
      extent: 1.4,
      items: [
        { type: "curve3d", points: bottomLoop, tone: "neutral", emphasis: "normal" },
        { type: "curve3d", points: topLoop, tone: "neutral", emphasis: "normal" },
        ...pillars,
        { type: "vector3d", from: [0, 0, 0], to: applyMat3(s.turn, [1.05, 0, 0]), tone: "primary", label: "e_1" },
        { type: "vector3d", from: [0, 0, 0], to: applyMat3(s.turn, [0, 0.95, 0]), tone: "force", label: "e_2" },
        { type: "vector3d", from: [0, 0, 0], to: applyMat3(s.turn, [0, 0, 0.85]), tone: "secondary", label: "e_3" },
        { type: "vector3d", from: [0, 0, 0], to: lDir, tone: "potential", label: "L" },
        { type: "vector3d", from: [0, 0, 0], to: wDir, tone: "reference", style: "dashed", label: "ω" },
      ],
    };

    if (lens === "rates") {
      const end = Math.max(12, s.t);
      return [
        bodyView,
        {
          kind: "plot2d",
          id: "omega-components",
          title: "Principal Angular Velocities ω_k(t)",
          caption: "Spin about e_1 or e_3 oscillates boundedly; spin about e_2 flips repeatedly between +Ω_0 and −Ω_0",
          domain: { x: [end - 12, end], y: [-3.6, 3.6] },
          axisLabels: { x: "t (s)", y: "ω_k (rad/s)" },
          series: [
            { label: "ω_1", points: s.omegaSeries1, tone: "primary" },
            { label: "ω_2", points: s.omegaSeries2, tone: "force" },
            { label: "ω_3", points: s.omegaSeries3, tone: "secondary" },
          ],
        },
      ];
    }

    // Energy ellipsoid semi-axes in scaled body-frame angular-momentum space: c_L = 1.15 along L_3.
    const cL = 1.15;
    const aL = cL * Math.sqrt(q.i1 / q.i3);
    const bL = cL * Math.sqrt(q.i2 / q.i3);

    const ring12: Vec3[] = [];
    const ring23: Vec3[] = [];
    const ring13: Vec3[] = [];
    const sepPlus: Vec3[] = [];
    const sepMinus: Vec3[] = [];
    const slope = Math.sqrt((q.i3 * (q.i2 - q.i1)) / (q.i1 * (q.i3 - q.i2)));

    for (let i = 0; i <= 84; i++) {
      const u = (i / 84) * Math.PI * 2;
      ring12.push([aL * Math.cos(u), bL * Math.sin(u), 0]);
      ring23.push([0, bL * Math.cos(u), cL * Math.sin(u)]);
      ring13.push([aL * Math.cos(u), 0, cL * Math.sin(u)]);

      const rSep = bL;
      const l1 = (rSep * Math.cos(u)) / Math.hypot(1, slope);
      const l2 = rSep * Math.sin(u);
      const l3 = slope * l1;
      sepPlus.push([l1, l2, l3]);
      sepMinus.push([l1, l2, -l3]);
    }

    const latestL = s.polhode[s.polhode.length - 1] ?? ([0, 0, 0] as const);

    return [
      bodyView,
      {
        kind: "scene3d",
        id: "poinsot-ellipsoid",
        title: "Path of L on the Energy Ellipsoid (Body Frame)",
        caption: "Constant T fixes the ellipsoid; constant L² cuts closed rings near ±L_1 and ±L_3, separated by the saddle X through ±L_2",
        extent: 1.38,
        items: [
          { type: "curve3d", points: ring12, tone: "muted", style: "dashed", emphasis: "faint" },
          { type: "curve3d", points: ring23, tone: "muted", style: "dashed", emphasis: "faint" },
          { type: "curve3d", points: ring13, tone: "muted", style: "dashed", emphasis: "faint" },
          { type: "curve3d", points: sepPlus, tone: "force", style: "dashed", emphasis: "faint" },
          { type: "curve3d", points: sepMinus, tone: "force", style: "dashed", emphasis: "faint" },
          { type: "vector3d", from: [0, 0, 0], to: [1.22, 0, 0], tone: "muted", style: "dashed", label: "L_1" },
          { type: "vector3d", from: [0, 0, 0], to: [0, 1.22, 0], tone: "muted", style: "dashed", label: "L_2" },
          { type: "vector3d", from: [0, 0, 0], to: [0, 0, 1.26], tone: "muted", style: "dashed", label: "L_3" },
          { type: "curve3d", points: s.polhode, tone: "primary", emphasis: "strong" },
          { type: "vector3d", from: [0, 0, 0], to: latestL, tone: "potential", label: "L" },
          { type: "body3d", at: latestL, tone: "primary", size: "sm" },
        ],
      },
    ];
  },

  meters(s, q) {
    const tNow = kineticEnergy(s.omega, q);
    const lNow = norm3(angularMomentumBody(s.omega, q));
    const tDrift = Math.abs(tNow / Math.max(1e-9, s.t0) - 1);
    const lDrift = Math.abs(lNow / Math.max(1e-9, s.lMag0) - 1);
    const maxDrift = Math.max(tDrift, lDrift);

    let rateLabel = "Growth rate Γ";
    let rateVal = MAIN_SPIN * Math.sqrt(((q.i3 - q.i2) * (q.i2 - q.i1)) / (q.i1 * q.i3));
    if (q.axis === "1") {
      rateLabel = "Wobble freq. Ω_1";
      rateVal = MAIN_SPIN * Math.sqrt(((q.i3 - q.i1) * (q.i2 - q.i1)) / (q.i2 * q.i3));
    } else if (q.axis === "3") {
      rateLabel = "Wobble freq. Ω_3";
      rateVal = MAIN_SPIN * Math.sqrt(((q.i3 - q.i1) * (q.i3 - q.i2)) / (q.i1 * q.i2));
    }

    return [
      { id: "time", label: "Time", value: s.t.toFixed(1), unit: "s" },
      { id: "kin", label: "Kinetic energy T", value: tNow.toFixed(3), unit: "J" },
      { id: "ang", label: "|L|", value: lNow.toFixed(3), unit: "kg·m²/s" },
      { id: "lin", label: rateLabel, value: rateVal.toFixed(3), unit: "rad/s" },
      {
        id: "drift",
        label: "Max invariant error",
        value: (maxDrift * 100).toFixed(4),
        unit: "%",
        tone: maxDrift < 1e-4 ? "ok" : "warn",
      },
    ];
  },

  challenges: [
    {
      id: "racket-unstable-axis",
      kicker: "Prediction 1 · Which Principal Axis Flips?",
      question:
        "A book or tennis racket with three distinct principal moments I_1 < I_2 < I_3 is tossed spinning into the air with a slight wobble ε = 0.15 rad/s and no external torque. About which principal axis is the spin unstable?",
      mathLatex:
        "I_1\\dot{\\omega}_1 = (I_2 - I_3)\\omega_2\\omega_3, \\quad I_2\\dot{\\omega}_2 = (I_3 - I_1)\\omega_3\\omega_1, \\quad I_3\\dot{\\omega}_3 = (I_1 - I_2)\\omega_1\\omega_2",
      setupPatch: { axis: "2", i1: 1.6, i2: 2.6, i3: 3.4, wobble: 0.15 },
      choices: [
        {
          id: "smallest",
          text: "Axis 1 (the smallest moment I_1), because small inertia offers the least gyroscopic resistance.",
        },
        {
          id: "intermediate",
          text: "Axis 2 (the intermediate moment I_2), where the two transverse Euler couplings share the same sign and feed each other exponentially.",
        },
        {
          id: "largest",
          text: "Axis 3 (the largest moment I_3), because it carries the highest angular momentum at fixed spin.",
        },
      ],
      correctId: "intermediate",
      explanation:
        "Near axis 2 (ω_2 ≈ Ω_0), both (I_2 − I_3) and (I_1 − I_2) are negative, giving ω̈_1 = +Γ² ω_1 with real growth rate Γ > 0. Near axis 1 or axis 3, the two differences have opposite signs, giving ω̈ = −Ω² ω and bounded harmonic wobble.",
    },
    {
      id: "racket-poinsot-geometry",
      kicker: "Prediction 2 · Poinsot's Surface Intersection",
      question:
        "On the body-frame energy ellipsoid, why does a spin started near +L_2 swing all the way across to −L_2 instead of staying near the equator?",
      mathLatex:
        "L_1^2 + L_2^2 + L_3^2 = L^2, \\qquad \\frac{L_1^2}{2I_1 T} + \\frac{L_2^2}{2I_2 T} + \\frac{L_3^2}{2I_3 T} = 1",
      setupPatch: { axis: "2", i1: 1.4, i2: 2.2, i3: 3.6, wobble: 0.2 },
      choices: [
        {
          id: "energy-loss",
          text: "Tumbling converts rotational kinetic energy T into angular momentum until L reverses.",
        },
        {
          id: "saddle-separatrix",
          text: "The constant-L sphere touches the middle semi-axis √(2I_2 T) at a saddle X, so adjacent level curves wrap all the way around the ellipsoid to −L_2.",
        },
        {
          id: "space-flip",
          text: "The angular momentum vector L flips upside-down in the laboratory frame every half-period.",
        },
      ],
      correctId: "saddle-separatrix",
      explanation:
        "In torque-free flight, L is completely fixed in the laboratory frame, and both T and L² stay constant. At the smallest and largest semi-axes of the energy ellipsoid, a sphere of radius L cuts small closed caps around ±L_1 or ±L_3. At the intermediate semi-axis √(2I_2 T), the two surfaces meet along two great-circle separatrices crossing at ±L_2, carrying the body frame through a 180° flip relative to fixed L.",
    },
  ],

  notes: [
    {
      heading: "Linear Stability Around the Three Principal Axes",
      paragraphs: [
        "Linearising Euler's torque-free equations around a steady spin Ω_0 along axis 1 (minimum inertia) or axis 3 (maximum inertia) produces a harmonic oscillator with real wobble frequency.",
        "Linearising around the intermediate axis 2 reverses the sign in the second-order equation, replacing oscillation by exponential growth at rate Γ.",
      ],
      equationLatex:
        "\\ddot{\\omega}_1 - \\Gamma^2\\omega_1 = 0, \\qquad \\Gamma = \\Omega_0\\sqrt{\\frac{(I_3 - I_2)(I_2 - I_1)}{I_1 I_3}}",
    },
    {
      heading: "Poinsot's Geometric Picture",
      paragraphs: [
        "In the body's angular-momentum coordinates (L_1, L_2, L_3), every torque-free trajectory lies on the intersection of the sphere L_1² + L_2² + L_3² = L² with the energy ellipsoid L_1²/(2I_1 T) + L_2²/(2I_2 T) + L_3²/(2I_3 T) = 1.",
        "The poles ±L_1 and ±L_3 are elliptic centres surrounded by small closed loops, whereas ±L_2 are hyperbolic saddles linked by the figure-eight separatrix L² = 2I_2 T.",
      ],
      equationLatex:
        "2I_1 T \\le L^2 \\le 2I_3 T, \\qquad L^2 = 2I_2 T \\;\\;(\\text{separatrix planes})",
    },
  ],
});
