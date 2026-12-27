import { cross3, type Vec3 } from "../../src/physics/linalg3d";
import { defineLab, type Scene2DItem, type Scene3DItem, type SketchLayer, type ViewDescriptor } from "../../src/studio/types";

type PrincipalParams = {
  axesDeg: number;
  omegaDeg: number;
  x3: number;
  y3: number;
};

interface PrincipalState {
  t: number;
  spinPhase: number;
}

const SPIN_SPEED = 2.2; // rad/s around the chosen in-plane axle ω

interface LaminaTensor {
  ixx: number;
  iyy: number;
  izz: number;
  ixy: number;
  ixxP: number;
  iyyP: number;
  ixyP: number;
  i1: number;
  i2: number;
  beta1Rad: number;
  lx: number;
  ly: number;
  wx: number;
  wy: number;
  misalignDeg: number;
  torqueMag: number;
}

/** Active Rodrigues rotation by angle φ around unit axis u in ℝ³. */
function rotateAroundAxis(v: Vec3, u: Vec3, phi: number): Vec3 {
  const c = Math.cos(phi);
  const s = Math.sin(phi);
  const dot = v[0] * u[0] + v[1] * u[1] + v[2] * u[2];
  const cr = cross3(u, v);
  return [
    v[0] * c + cr[0] * s + u[0] * dot * (1 - c),
    v[1] * c + cr[1] * s + u[1] * dot * (1 - c),
    v[2] * c + cr[2] * s + u[2] * dot * (1 - c),
  ];
}

function computeLamina(q: PrincipalParams): LaminaTensor {
  const masses: ReadonlyArray<{ m: number; x: number; y: number }> = [
    { m: 2, x: 1, y: 0 },
    { m: 1, x: 0, y: 2 },
    { m: 1, x: q.x3, y: q.y3 },
  ];

  let ixx = 0;
  let iyy = 0;
  let ixy = 0;
  for (const p of masses) {
    ixx += p.m * p.y * p.y;
    iyy += p.m * p.x * p.x;
    ixy -= p.m * p.x * p.y;
  }
  const izz = ixx + iyy;

  const b = (q.axesDeg * Math.PI) / 180;
  const c = Math.cos(b);
  const s = Math.sin(b);
  const ixxP = ixx * c * c + 2 * ixy * c * s + iyy * s * s;
  const iyyP = ixx * s * s - 2 * ixy * c * s + iyy * c * c;
  const ixyP = -(ixx - iyy) * c * s + ixy * (c * c - s * s);

  const avg = 0.5 * (ixx + iyy);
  const rad = Math.hypot(0.5 * (ixx - iyy), ixy);
  const i1 = avg - rad;
  const i2 = avg + rad;

  let beta1Rad = 0;
  if (rad > 1e-8) {
    beta1Rad = Math.atan2(-(ixx - i1), ixy);
    if (beta1Rad > Math.PI / 2) beta1Rad -= Math.PI;
    if (beta1Rad <= -Math.PI / 2) beta1Rad += Math.PI;
  }

  const wAng = (q.omegaDeg * Math.PI) / 180;
  const wx = Math.cos(wAng);
  const wy = Math.sin(wAng);
  const lx = (ixx * wx + ixy * wy) * SPIN_SPEED;
  const ly = (ixy * wx + iyy * wy) * SPIN_SPEED;
  const lMag = Math.hypot(lx, ly);
  const dot = lMag > 1e-9 ? Math.max(-1, Math.min(1, (lx * wx + ly * wy) / lMag)) : 1;
  const misalignDeg = (Math.acos(dot) * 180) / Math.PI;
  // Bearing torque magnitude |τ| = |ω × L| required to hold axle ω fixed at spin rate SPIN_SPEED:
  const torqueMag = Math.abs(SPIN_SPEED * (wx * ly - wy * lx));

  return { ixx, iyy, izz, ixy, ixxP, iyyP, ixyP, i1, i2, beta1Rad, lx, ly, wx, wy, misalignDeg, torqueMag };
}

function buildSketch(): ReadonlyArray<SketchLayer> {
  const ellipse: Array<readonly [number, number]> = [];
  for (let i = 0; i <= 80; i++) {
    const a = (i / 80) * Math.PI * 2;
    const u = 1.15 * Math.cos(a);
    const v = 0.62 * Math.sin(a);
    const th = 0.55;
    ellipse.push([u * Math.cos(th) - v * Math.sin(th), u * Math.sin(th) + v * Math.cos(th)]);
  }
  return [
    { role: "secondary", points: ellipse },
    {
      role: "primary",
      points: [
        [-0.95, -0.58],
        [0.95, 0.58],
      ],
    },
    {
      role: "accent",
      points: [
        [0, 0],
        [0.35, 1.05],
      ],
    },
  ];
}

export default defineLab<PrincipalParams, PrincipalState>({
  id: "finding-principal-axes",
  kind: "demo",
  unit: "Chapter 4.4 · Inertia Tensor & Principal Axes",
  title: "Finding the Principal Axes of a Spinning Lamina",
  subtitle:
    "Rotate the trial axes (x', y') of a three-mass lamina until I'_xy vanishes, and swing the spin axle ω onto a principal axis so the wobbling cone of L(t) collapses onto ω.",
  tags: ["Inertia Tensor", "Principal Axes", "Dynamic Balance", "Eigenvalues"],
  sketch: buildSketch,
  lenses: [
    { id: "spin3d", label: "3D Spinning Axle · Cone of L(t)" },
    { id: "plane", label: "2D Body Frame · (x, y)" },
  ],
  steps: [
    {
      id: "off-diagonal-coupling",
      title: "1. Off-Diagonal I_xy Makes L(t) Wobble Around the Axle",
      prose:
        "Load Example 4.5 of the notes: masses 2 kg at (1, 0), 1 kg at (0, 2) and 1 kg at (1, 1). At β = 0°, I_xy = −1.000 kg·m². Spin the lamina around the x-axis (ω at 0°): L tilts 11.3° away from ω and sweeps out a cone in 3D as the lamina spins, forcing the bearings to supply a rotating torque τ = ω × L.",
      equationLatex:
        "\\mathsf{I} = \\begin{pmatrix} 5 & -1 & 0 \\\\ -1 & 3 & 0 \\\\ 0 & 0 & 8 \\end{pmatrix}\\,\\text{kg}\\,\\text{m}^2 \\implies \\boldsymbol{\\tau} = \\boldsymbol{\\omega}\\times\\mathbf{L} \\neq \\mathbf{0}",
      patch: { axesDeg: 0, omegaDeg: 0, x3: 1.0, y3: 1.0 },
    },
    {
      id: "diagonalise-axes",
      title: "2. Turn the Body Axes to β = 67.5° to Kill I'_xy",
      prose:
        "Switch to the 2D Body Frame lens and rotate the trial axes anticlockwise by β = 67.5° (from tan 2β = 2I_xy/(I_xx − I_yy) = −1). Watch the matrix on the right: I'_xy drops to 0.000, exposing principal moments I_1 = 4 − √2 ≈ 2.586 and I_2 = 4 + √2 ≈ 5.414 kg·m², while I'_xx + I'_yy stays fixed at 8.000 = I_zz.",
      equationLatex:
        "\\tan(2\\beta) = \\frac{2I_{xy}}{I_{xx} - I_{yy}} = -1 \\implies \\beta = 67.5^\\circ,\\quad I_{1,2} = (4 \\mp \\sqrt{2})\\,\\text{kg}\\,\\text{m}^2",
      lens: "plane",
      patch: { axesDeg: 67.5, omegaDeg: 0, x3: 1.0, y3: 1.0 },
    },
    {
      id: "align-omega-e1",
      title: "3. Point the Spin Axle ω Along e_1: The Cone Collapses",
      prose:
        "Return to the 3D Spinning Axle view and swing ω to 67.5°, directly along principal axis e_1. Because e_1 is an eigenvector of I, L = I_1 ω locks dead still along the axle: the wobbling cone of L(t) vanishes, ∠(L, ω) = 0.0°, and the shaking bearing torque drops to zero. (Try −22.5° along e_2 as well.)",
      equationLatex:
        "\\mathsf{I}\\,\\hat{\\mathbf{e}}_1 = I_1\\,\\hat{\\mathbf{e}}_1 \\quad\\Longleftrightarrow\\quad \\mathbf{L} = I_1\\boldsymbol{\\omega} \\parallel \\boldsymbol{\\omega},\\quad \\boldsymbol{\\tau} = \\mathbf{0}",
      lens: "spin3d",
      patch: { axesDeg: 67.5, omegaDeg: 67.5, x3: 1.0, y3: 1.0 },
    },
    {
      id: "move-mass-symmetry",
      title: "4. Move the Third Mass Onto a Symmetry Line",
      prose:
        "Slide the third mass onto the y-axis at (0, −1.5). With every mass sitting on the x- or y-axis, x_i y_i = 0 for all three particles: I_xy vanishes already at β = 0°, so spinning around x (0°) is immediately dynamically balanced.",
      equationLatex:
        "x_i y_i = 0 \\;\\;\\forall i \\implies I_{xy} = -\\sum m_i x_i y_i = 0",
      lens: "spin3d",
      patch: { axesDeg: 0, omegaDeg: 0, x3: 0.0, y3: -1.5 },
    },
  ],
  defaultParams: {
    axesDeg: 0,
    omegaDeg: 0,
    x3: 1.0,
    y3: 1.0,
  },
  controls: [
    {
      kind: "slider",
      key: "axesDeg",
      label: "Angle of trial axes β",
      unit: "°",
      min: -90,
      max: 90,
      step: 2.5,
      digits: 1,
      resetsSimulation: false,
    },
    {
      kind: "slider",
      key: "omegaDeg",
      label: "Direction of spin axle ω",
      unit: "°",
      min: -90,
      max: 90,
      step: 2.5,
      digits: 1,
      resetsSimulation: false,
    },
    {
      kind: "slider",
      key: "x3",
      label: "3rd mass x_3",
      unit: "m",
      min: -2.0,
      max: 2.0,
      step: 0.5,
      digits: 1,
      resetsSimulation: false,
    },
    {
      kind: "slider",
      key: "y3",
      label: "3rd mass y_3",
      unit: "m",
      min: -2.0,
      max: 2.0,
      step: 0.5,
      digits: 1,
      resetsSimulation: false,
    },
  ],
  dt: 0.016,
  stepsPerFrame: 1,

  init() {
    return { t: 0, spinPhase: 0 };
  },

  step(s, _q, dt) {
    let spinPhase = s.spinPhase + SPIN_SPEED * dt;
    if (spinPhase > Math.PI * 2) spinPhase -= Math.PI * 2;
    return { t: s.t + dt, spinPhase };
  },

  views(s, q, lens) {
    const t = computeLamina(q);
    const maxCoupling = Math.hypot(0.5 * (t.ixx - t.iyy), t.ixy);
    const alignment = maxCoupling < 1e-8 ? 1 : Math.max(0, Math.min(1, 1 - Math.abs(t.ixyP) / maxCoupling));
    const alignTone = Math.abs(t.ixyP) < 1e-3 ? "ok" : Math.abs(t.ixyP) < 0.35 ? "warn" : "err";
    const statusText =
      Math.abs(t.ixyP) < 1e-3
        ? `Principal axes found! I'_xy = 0, and planar trace I'_xx + I'_yy = ${t.izz.toFixed(2)} kg·m² = I_3.`
        : `Off-diagonal product I'_xy = ${t.ixyP.toFixed(3)} kg·m² is still nonzero; rotate β until it vanishes.`;

    const matrixView: ViewDescriptor = {
      kind: "matrix",
      id: "rotated-inertia-tensor",
      title: "Inertia Tensor I'(β) in Trial Body Axes (x', y', z)",
      caption: "I'_xx + I'_yy = I_1 + I_2 = I_zz stays invariant for every angle β",
      symbolLatex: "I' = R_z(β) I R_z(β)ᵀ   (kg·m²)",
      rows: [
        [t.ixxP, t.ixyP, 0],
        [t.ixyP, t.iyyP, 0],
        [0, 0, t.izz],
      ],
      gauge: {
        label: "Principal-Axis Diagonalisation   1 − |I'_xy| / max |I'_xy|",
        value: alignment,
        tone: alignTone,
        statusText,
      },
    };

    if (lens === "plane") {
      const b = (q.axesDeg * Math.PI) / 180;
      const ux: readonly [number, number] = [Math.cos(b), Math.sin(b)];
      const uy: readonly [number, number] = [-Math.sin(b), Math.cos(b)];

      const e1: readonly [number, number] = [Math.cos(t.beta1Rad), Math.sin(t.beta1Rad)];
      const e2: readonly [number, number] = [-Math.sin(t.beta1Rad), Math.cos(t.beta1Rad)];

      const lScale = 2.0 / Math.max(2, t.i2 * SPIN_SPEED);
      const lVec: readonly [number, number] = [t.lx * lScale, t.ly * lScale];
      const wVec: readonly [number, number] = [t.wx * 1.75, t.wy * 1.75];

      const items2d: Scene2DItem[] = [
        {
          type: "polygon",
          points: [
            [1, 0],
            [0, 2],
            [q.x3, q.y3],
          ],
          tone: "neutral",
        },
        {
          type: "curve",
          points: [
            [-2.5 * e1[0], -2.5 * e1[1]],
            [2.5 * e1[0], 2.5 * e1[1]],
          ],
          tone: "reference",
          style: "dashed",
          emphasis: "faint",
          label: "e_1",
        },
        {
          type: "curve",
          points: [
            [-2.5 * e2[0], -2.5 * e2[1]],
            [2.5 * e2[0], 2.5 * e2[1]],
          ],
          tone: "reference",
          style: "dashed",
          emphasis: "faint",
          label: "e_2",
        },
        { type: "vector", from: [0, 0], to: [2.25 * ux[0], 2.25 * ux[1]], tone: "secondary", style: "dashed", label: "x'" },
        { type: "vector", from: [0, 0], to: [2.25 * uy[0], 2.25 * uy[1]], tone: "secondary", style: "dashed", label: "y'" },
        { type: "vector", from: [0, 0], to: wVec, tone: "primary", label: "ω" },
        { type: "vector", from: [0, 0], to: lVec, tone: "potential", label: "L" },
        { type: "body", at: [0, 0], tone: "muted", size: "sm" },
        { type: "body", at: [1, 0], tone: "neutral", size: "lg", label: "2 kg" },
        { type: "body", at: [0, 2], tone: "neutral", size: "md", label: "1 kg" },
        { type: "body", at: [q.x3, q.y3], tone: "force", size: "md", label: "m_3 (1 kg)" },
      ];

      return [
        {
          kind: "scene2d",
          id: "lamina-axes-2d",
          title: "2D Body Frame (x, y): Trial Axes (x', y') and L = Iω",
          caption: "Dashed lines mark true principal axes (e_1, e_2) · L aligns with ω only along e_1 or e_2",
          domain: { x: [-2.8, 2.8], y: [-2.8, 2.8] },
          axisLabels: { x: "x (m)", y: "y (m)" },
          items: items2d,
        },
        matrixView,
      ];
    }

    // 3D spinning lamina around fixed axle u_ω = (wx, wy, 0) in space
    const uOmega: Vec3 = [t.wx, t.wy, 0];
    const scalePos = 0.52;
    const p1 = rotateAroundAxis([1 * scalePos, 0, 0], uOmega, s.spinPhase);
    const p2 = rotateAroundAxis([0, 2 * scalePos, 0], uOmega, s.spinPhase);
    const p3 = rotateAroundAxis([q.x3 * scalePos, q.y3 * scalePos, 0], uOmega, s.spinPhase);

    const b = (q.axesDeg * Math.PI) / 180;
    const xPrimeTip = rotateAroundAxis([1.12 * Math.cos(b), 1.12 * Math.sin(b), 0], uOmega, s.spinPhase);
    const yPrimeTip = rotateAroundAxis([-1.12 * Math.sin(b), 1.12 * Math.cos(b), 0], uOmega, s.spinPhase);

    const lScale3d = 1.25 / Math.max(2, t.i2 * SPIN_SPEED);
    const lBody0: Vec3 = [t.lx * lScale3d, t.ly * lScale3d, 0];
    const lLive = rotateAroundAxis(lBody0, uOmega, s.spinPhase);
    const tauLive = cross3([t.wx * 0.95, t.wy * 0.95, 0], lLive);

    // Cone rim swept out by L(t) around the fixed axle ω
    const lConeRim: Vec3[] = [];
    for (let i = 0; i <= 48; i++) {
      lConeRim.push(rotateAroundAxis(lBody0, uOmega, (i / 48) * Math.PI * 2));
    }

    const items3d: Scene3DItem[] = [
      {
        type: "curve3d",
        points: [
          [-1.35 * t.wx, -1.35 * t.wy, 0],
          [1.35 * t.wx, 1.35 * t.wy, 0],
        ],
        tone: "muted",
        style: "dashed",
        emphasis: "faint",
        label: "axle",
      },
      { type: "curve3d", points: [p1, p2, p3, p1], tone: "neutral", emphasis: "normal" },
      { type: "curve3d", points: [[0, 0, 0], p1], tone: "muted", emphasis: "faint" },
      { type: "curve3d", points: [[0, 0, 0], p2], tone: "muted", emphasis: "faint" },
      { type: "curve3d", points: [[0, 0, 0], p3], tone: "muted", emphasis: "faint" },
      { type: "vector3d", from: [0, 0, 0], to: xPrimeTip, tone: "secondary", style: "dashed", label: "x'" },
      { type: "vector3d", from: [0, 0, 0], to: yPrimeTip, tone: "secondary", style: "dashed", label: "y'" },
      ...(t.misalignDeg > 0.3
        ? [
            { type: "curve3d" as const, points: lConeRim, tone: "potential" as const, style: "dashed" as const, emphasis: "faint" as const },
            { type: "vector3d" as const, from: [0, 0, 0] as const, to: tauLive, tone: "force" as const, label: "τ = ω×L" },
          ]
        : []),
      { type: "vector3d", from: [0, 0, 0], to: [1.22 * t.wx, 1.22 * t.wy, 0], tone: "primary", label: "ω" },
      { type: "vector3d", from: [0, 0, 0], to: lLive, tone: "potential", label: "L(t)" },
      { type: "body3d", at: p1, tone: "neutral", size: "lg" },
      { type: "body3d", at: p2, tone: "neutral", size: "md" },
      { type: "body3d", at: p3, tone: "force", size: "md" },
    ];

    return [
      {
        kind: "scene3d",
        id: "lamina-spin-3d",
        title: "3D Lamina Spinning About Fixed Axle ω",
        caption: "When ω misses the principal axes, L(t) sweeps a dashed cone and demands bearing torque τ = ω × L",
        extent: 1.42,
        items: items3d,
      },
      matrixView,
    ];
  },

  meters(_s, q) {
    const t = computeLamina(q);
    return [
      { id: "i12", label: "Eigenvalues (I_1, I_2)", value: `${t.i1.toFixed(2)}, ${t.i2.toFixed(2)}`, unit: "kg·m²" },
      { id: "ixyp", label: "I'_xy", value: t.ixyP.toFixed(3), unit: "kg·m²", tone: Math.abs(t.ixyP) < 1e-3 ? "ok" : "neutral" },
      { id: "trace", label: "Trace I'_xx + I'_yy + I_zz", value: (t.ixxP + t.iyyP + t.izz).toFixed(2), unit: "kg·m²" },
      {
        id: "angle-lw",
        label: "Angle ∠(L, ω)",
        value: t.misalignDeg.toFixed(1),
        unit: "°",
        tone: t.misalignDeg < 0.2 ? "ok" : "warn",
      },
      {
        id: "torque",
        label: "Bearing |τ| = |ω×L|",
        value: t.torqueMag.toFixed(2),
        unit: "N·m",
        tone: t.torqueMag < 0.05 ? "ok" : "warn",
      },
    ];
  },

  challenges: [
    {
      id: "principal-axes-trace-and-alignment",
      kicker: "Concept Check · Invariants and Dynamic Balance",
      question:
        "In Example 4.5 (x_3 = 1 m, y_3 = 1 m), I_xx = 5 and I_yy = 3 kg·m² at β = 0°. As you rotate the trial axes (x', y') to β = 67.5° while holding the physical spin axle ω fixed along the x-axis (0°), what happens to I'_xy and to the wobbling cone of L(t)?",
      mathLatex:
        "\\operatorname{Tr}(\\mathsf{I}') = I'_{xx} + I'_{yy} + I_{zz}, \\qquad \\boldsymbol{\\tau} = \\boldsymbol{\\omega}\\times\\mathbf{L}",
      setupPatch: { axesDeg: 67.5, omegaDeg: 0, x3: 1.0, y3: 1.0 },
      choices: [
        {
          id: "both-align",
          text: "I'_xy vanishes AND the physical cone of L(t) collapses onto ω as soon as the coordinate axes reach 67.5°.",
        },
        {
          id: "matrix-diag-l-unchanged",
          text: "I'_xy vanishes and I'_xx + I'_yy stays equal to 8 kg·m², while L(t) keeps wobbling around ω until the physical axle ω itself is turned onto 67.5° or −22.5°.",
        },
        {
          id: "trace-shrinks",
          text: "I'_xy vanishes because the sum I'_xx + I'_yy shrinks by 2|I_xy| = 2 kg·m².",
        },
      ],
      correctId: "matrix-diag-l-unchanged",
      explanation:
        "Rotating coordinate axes diagonalises the matrix I' at β = 67.5° while preserving the trace I'_xx + I'_yy = 5 + 3 = 8 kg·m², but relabelling axes cannot balance a physical axle. The wobbling cone of L(t) and the shaking torque τ = ω × L vanish only when ω itself points along a principal axis (67.5° or −22.5°).",
    },
  ],

  notes: [
    {
      heading: "Diagonalising a Planar Lamina",
      paragraphs: [
        "For any flat lamina in the xy-plane (z_i = 0), I_xz = I_yz = 0 and the perpendicular-axis theorem fixes I_zz = I_xx + I_yy. Rotating the in-plane axes anticlockwise by β eliminates I'_xy when tan(2β) = 2I_xy / (I_xx − I_yy).",
      ],
      equationLatex:
        "I_{1,2} = \\frac{I_{xx} + I_{yy}}{2} \\mp \\sqrt{\\left(\\frac{I_{xx} - I_{yy}}{2}\\right)^{\\!2} + I_{xy}^2}, \\qquad I_1 + I_2 = I_{zz}",
    },
    {
      heading: "Physical Meaning of Principal Axes",
      paragraphs: [
        "Because I is real and symmetric, its three principal axes (e_1, e_2, e_3) are mutually orthogonal eigenvectors: I e_k = I_k e_k. Spinning a rigid body about a fixed axle produces L ∥ ω (zero rotating bearing torque τ = ω × L) if and only if ω lies along a principal axis.",
      ],
      equationLatex:
        "\\mathbf{L} = \\mathsf{I}\\boldsymbol{\\omega} = \\lambda\\boldsymbol{\\omega} \\quad\\Longleftrightarrow\\quad \\det(\\mathsf{I} - \\lambda\\mathsf{1}) = 0",
    },
  ],
});
