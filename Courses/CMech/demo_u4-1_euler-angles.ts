import {
  applyMat3,
  cross3,
  mulMat3,
  norm3,
  rotX,
  rotY,
  rotZ,
  type Mat3,
  type Vec3,
} from "../../src/physics/linalg3d";
import { defineLab, type Scene3DItem, type SketchLayer } from "../../src/studio/types";

type EulerParams = {
  convention: string;
  alphaDeg: number;
  betaDeg: number;
  gammaDeg: number;
  autoSpin: string;
};

interface EulerState {
  t: number;
  livePsiDeg: number;
}

function buildRotationMatrix(
  convention: string,
  aDeg: number,
  bDeg: number,
  gDeg: number,
): {
  rTotal: Mat3;
  lineOfNodes: Vec3;
  axis1: Vec3;
  axis3: Vec3;
} {
  const a = (aDeg * Math.PI) / 180;
  const b = (bDeg * Math.PI) / 180;
  const g = (gDeg * Math.PI) / 180;

  if (convention === "zyx") {
    const r1 = rotZ(a);
    const r12 = mulMat3(r1, rotY(b));
    const rTotal = mulMat3(r12, rotX(g));
    return {
      rTotal,
      lineOfNodes: applyMat3(r1, [0, 1, 0]),
      axis1: [0, 0, 1],
      axis3: applyMat3(r12, [1, 0, 0]),
    };
  }

  const r1 = rotZ(a);
  const r12 = mulMat3(r1, rotX(b));
  const rTotal = mulMat3(r12, rotZ(g));
  return {
    rTotal,
    lineOfNodes: applyMat3(r1, [1, 0, 0]),
    axis1: [0, 0, 1],
    axis3: applyMat3(r12, [0, 0, 1]),
  };
}

/** Goldstein's R, as in the notes: row i holds the space components of body axis i, so R is the transpose of the turning matrix. */
function directionCosines(turn: Mat3): Mat3 {
  return [
    [turn[0][0], turn[1][0], turn[2][0]],
    [turn[0][1], turn[1][1], turn[2][1]],
    [turn[0][2], turn[1][2], turn[2][2]],
  ];
}

type LockTone = "ok" | "warn" | "err";

/** Lock is exact only where the two axes coincide; close to it the angles are still valid, but badly behaved. */
function lockState(independence: number): { tone: LockTone; status: string; text: string } {
  if (independence < 1e-6) {
    return {
      tone: "err",
      status: "Gimbal Lock",
      text: "SINGULARITY (GIMBAL LOCK): the 1st and 3rd rotation axes have collapsed into one!",
    };
  }
  if (independence < 0.35) {
    return {
      tone: "warn",
      status: "Near Lock",
      text: "Close to gimbal lock: still three independent axes, but small turns of the body need large changes of angle.",
    };
  }
  return { tone: "ok", status: "Full Rank (3)", text: "Full 3D rank: all three Euler rotation axes span ℝ³." };
}

function buildHeroSketch(): ReadonlyArray<SketchLayer> {
  const eqRing: Array<readonly [number, number]> = [];
  const tiltedRing: Array<readonly [number, number]> = [];
  for (let i = 0; i <= 90; i++) {
    const a = (i / 90) * Math.PI * 2;
    eqRing.push([Math.cos(a), 0.38 * Math.sin(a)]);
    const x = Math.cos(a);
    const y = 0.38 * Math.sin(a);
    tiltedRing.push([x * 0.82 - y * 0.52, x * 0.45 + y * 0.88]);
  }
  return [
    { role: "secondary", points: eqRing },
    { role: "primary", points: tiltedRing },
    {
      role: "accent",
      points: [
        [-1.05, -0.32],
        [1.05, 0.32],
      ],
    },
  ];
}

export default defineLab<EulerParams, EulerState>({
  id: "euler-angles-gimbal",
  kind: "demo",
  unit: "Rigid Body Kinematics · 3D Orientation",
  title: "Euler Angles, Line of Nodes & Gimbal Lock",
  subtitle:
    "Step through the three successive 3D rotations (φ, θ, ψ) of a symmetric rigid body and watch two rotation axes collapse into one at the gimbal-lock singularity.",
  tags: ["Guided Demo", "Proper ZXZ vs Tait–Bryan ZYX", "Interactive 3D"],
  sketch: buildHeroSketch,

  steps: [
    {
      id: "precession-phi",
      title: "1st Rotation (φ): Precession & the Line of Nodes",
      prose:
        "Start in the Goldstein Z–X'–Z'' convention with θ = 0, ψ = 0, and rotate by φ = 45° about the fixed vertical Space Z-axis. This swings the X-axis forward into a new intermediate direction called the Line of Nodes N.",
      equationLatex:
        "R_Z(\\phi):\\quad (\\hat{\\mathbf{X}}, \\hat{\\mathbf{Y}}, \\hat{\\mathbf{Z}}) \\longrightarrow (\\hat{\\mathbf{N}}, \\hat{\\mathbf{Y}}', \\hat{\\mathbf{Z}})",
      patch: { convention: "zxz", alphaDeg: 45, betaDeg: 0, gammaDeg: 0, autoSpin: "off" },
    },
    {
      id: "nutation-theta",
      title: "2nd Rotation (θ): Nutation Tilts the Symmetry Axis",
      prose:
        "Now tilt by θ = 45° about that Line of Nodes N. The body's symmetry axis e₃ leans away from Space Z, tilting the body's equatorial disc against the horizontal plane. Drag the 3D viewport to inspect how N is the exact intersection line of the two planes!",
      equationLatex:
        "R_{N}(\\theta):\\quad \\hat{\\mathbf{Z}} \\longrightarrow \\hat{\\mathbf{e}}_3,\\qquad \\cos\\theta = \\hat{\\mathbf{Z}}\\cdot\\hat{\\mathbf{e}}_3",
      patch: { convention: "zxz", alphaDeg: 45, betaDeg: 45, gammaDeg: 0, autoSpin: "off" },
    },
    {
      id: "spin-psi",
      title: "3rd Rotation (ψ): Intrinsic Spin About Body e₃",
      prose:
        "Finally spin the rigid body about its own tilted figure axis e₃! The body triad (e₁, e₂) revolves around e₃ while the tilt θ and Line of Nodes stay fixed. NB: R follows Goldstein and the notes. It takes components from the space axes to the body axes, so the first rotation, φ, stands on the right. Some books write the opposite order, φ on the left and ψ on the right. That matrix turns the body itself, and it is the transpose of this R.",
      equationLatex: "R(\\phi,\\theta,\\psi) = R_3(\\psi)\\,R_2(\\theta)\\,R_1(\\phi)",
      patch: { convention: "zxz", alphaDeg: 45, betaDeg: 45, gammaDeg: 35, autoSpin: "on" },
    },
    {
      id: "gimbal-lock",
      title: "Gimbal Lock Singularity (Axis Collapse!)",
      prose:
        "In Z–X'–Z'' when θ = 0° (or in aircraft Yaw–Pitch–Roll Z–Y'–X'' when Pitch β = 90°, loaded here!), the 1st and 3rd rotation axes lie along the same line! α and γ now turn the body about that one line, so you have lost one degree of freedom. Try it: here the two axes point in opposite directions, so adding 10° to both α and γ leaves the body exactly where it was.",
      equationLatex:
        "\\beta = 90^\\circ \\implies \\text{Axis}_1 \\parallel \\text{Axis}_3 \\quad (\\text{rank drops from } 3 \\to 2)",
      patch: { convention: "zyx", alphaDeg: 35, betaDeg: 90, gammaDeg: 20, autoSpin: "off" },
    },
  ],

  defaultParams: {
    convention: "zxz",
    alphaDeg: 45,
    betaDeg: 42,
    gammaDeg: 25,
    autoSpin: "off",
  },

  controls: [
    {
      kind: "segmented",
      key: "convention",
      label: "Rotation Sequence",
      options: [
        { value: "zxz", label: "Proper Euler Z–X'–Z'' (φ,θ,ψ)" },
        { value: "zyx", label: "Tait–Bryan Z–Y'–X'' (Yaw,Pitch,Roll)" },
      ],
      resetsSimulation: false,
    },
    {
      kind: "segmented",
      key: "autoSpin",
      label: "Continuous 3rd-Axis Spin",
      options: [
        { value: "off", label: "Manual Angles" },
        { value: "on", label: "Spin ψ̇ > 0" },
      ],
      resetsSimulation: false,
    },
    {
      kind: "slider",
      key: "alphaDeg",
      label: "1st Angle (φ or Yaw α)",
      unit: "°",
      min: -180,
      max: 180,
      step: 5,
      digits: 0,
      resetsSimulation: false,
    },
    {
      kind: "slider",
      key: "betaDeg",
      label: "2nd Angle (θ or Pitch β)",
      unit: "°",
      min: -90,
      max: 180,
      step: 5,
      digits: 0,
      resetsSimulation: false,
    },
    {
      kind: "slider",
      key: "gammaDeg",
      label: "3rd Angle (ψ or Roll γ)",
      unit: "°",
      min: -180,
      max: 180,
      step: 5,
      digits: 0,
      resetsSimulation: false,
    },
  ],

  dt: 0.016,
  stepsPerFrame: 1,

  init(params) {
    return { t: 0, livePsiDeg: params.gammaDeg };
  },

  step(state, params, dt) {
    if (params.autoSpin !== "on") {
      return { t: state.t + dt, livePsiDeg: params.gammaDeg };
    }
    let nextPsi = state.livePsiDeg + 55 * dt;
    if (nextPsi > 180) nextPsi -= 360;
    return { t: state.t + dt, livePsiDeg: nextPsi };
  },

  views(state, params) {
    const gamma = params.autoSpin === "on" ? state.livePsiDeg : params.gammaDeg;
    const { rTotal, lineOfNodes, axis1, axis3 } = buildRotationMatrix(
      params.convention,
      params.alphaDeg,
      params.betaDeg,
      gamma,
    );

    const spaceRing: Array<Vec3> = [];
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      spaceRing.push([1.15 * Math.cos(a), 1.15 * Math.sin(a), 0]);
    }

    const bodyRing: Array<Vec3> = [];
    const coneSpokes: Scene3DItem[] = [];
    const apex = applyMat3(rTotal, [0, 0, 0.95]);
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const pt = applyMat3(rTotal, [0.88 * Math.cos(a), 0.88 * Math.sin(a), 0.32]);
      bodyRing.push(pt);
      if (i % 9 === 0) {
        coneSpokes.push({
          type: "curve3d",
          points: [[0, 0, 0], pt, apex],
          tone: "muted",
          emphasis: "faint",
        });
      }
    }

    const items3d: Scene3DItem[] = [
      { type: "curve3d", points: spaceRing, tone: "muted", style: "dashed", emphasis: "faint" },
      { type: "vector3d", from: [0, 0, 0], to: [1.25, 0, 0], tone: "muted", style: "dashed", label: "X" },
      { type: "vector3d", from: [0, 0, 0], to: [0, 1.25, 0], tone: "muted", style: "dashed", label: "Y" },
      { type: "vector3d", from: [0, 0, 0], to: [0, 0, 1.32], tone: "muted", style: "dashed", label: "Z" },
      {
        type: "curve3d",
        points: [
          [-1.3 * lineOfNodes[0], -1.3 * lineOfNodes[1], -1.3 * lineOfNodes[2]],
          [1.3 * lineOfNodes[0], 1.3 * lineOfNodes[1], 1.3 * lineOfNodes[2]],
        ],
        tone: "reference",
        style: "dashed",
        label: params.convention === "zxz" ? "Line of Nodes N" : "Pitch Axis Y'",
      },
      ...coneSpokes,
      { type: "curve3d", points: bodyRing, tone: "primary", emphasis: "normal" },
      { type: "vector3d", from: [0, 0, 0], to: applyMat3(rTotal, [1.18, 0, 0]), tone: "force", label: "e₁" },
      { type: "vector3d", from: [0, 0, 0], to: applyMat3(rTotal, [0, 1.18, 0]), tone: "secondary", label: "e₂" },
      { type: "vector3d", from: [0, 0, 0], to: applyMat3(rTotal, [0, 0, 1.26]), tone: "potential", label: "e₃" },
      { type: "body3d", at: [0, 0, 0], tone: "neutral", size: "sm" },
    ];

    const independence = norm3(cross3(axis1, axis3));
    const lock = lockState(independence);

    return [
      {
        kind: "scene3d",
        id: "triad-3d",
        title: "3D Space Frame (X, Y, Z) vs. Rotating Body Frame (e₁, e₂, e₃)",
        caption: "Dashed ring: Space XY equator · Solid cone: Rigid body",
        extent: 1.45,
        items: items3d,
      },
      {
        kind: "matrix",
        id: "matrix-singularity",
        title: "Direction Cosine Matrix R & Axis Independence",
        caption: "Gimbal lock strikes when |Axis₁ × Axis₃| → 0",
        symbolLatex: "R (Space → Body Orthogonal Matrix, det R = +1)",
        rows: directionCosines(rTotal),
        gauge: {
          label: "Gimbal Axis Independence   |Axis₁ × Axis₃|",
          value: independence,
          tone: lock.tone,
          statusText: lock.text,
        },
      },
    ];
  },

  meters(state, params) {
    const gamma = params.autoSpin === "on" ? state.livePsiDeg : params.gammaDeg;
    const { rTotal, axis1, axis3 } = buildRotationMatrix(
      params.convention,
      params.alphaDeg,
      params.betaDeg,
      gamma,
    );
    const indep = norm3(cross3(axis1, axis3));
    const lock = lockState(indep);
    const trace = rTotal[0][0] + rTotal[1][1] + rTotal[2][2];
    const netAngleDeg =
      (Math.acos(Math.max(-1, Math.min(1, (trace - 1) / 2))) * 180) / Math.PI;

    return [
      { id: "seq", label: "Active Sequence", value: params.convention === "zxz" ? "Z–X'–Z''" : "Z–Y'–X''" },
      { id: "euler-net", label: "Euler Axis Angle Φ", value: netAngleDeg.toFixed(1), unit: "°" },
      {
        id: "rank",
        label: "|Axis₁ × Axis₃|",
        value: indep.toFixed(3),
        tone: lock.tone,
      },
      {
        id: "status",
        label: "Jacobian Status",
        value: lock.status,
        tone: lock.tone,
      },
    ];
  },

  challenges: [
    {
      id: "euler-gimbal-angle",
      kicker: "Concept Check · Where Does Gimbal Lock Hide?",
      question:
        "Spacecraft attitude computers avoid 3-angle Euler parameterizations (using 4-component quaternions instead) because of gimbal lock. At which middle angle does gimbal lock strike Proper Euler (Z–X'–Z'') versus Aircraft Tait–Bryan (Z–Y'–X'')?",
      mathLatex: "\\omega_Z = \\dot{\\phi} + \\dot{\\psi}\\cos\\theta \\quad (\\text{Proper } ZXZ)",
      setupPatch: { convention: "zxz", alphaDeg: 40, betaDeg: 0, gammaDeg: 25, autoSpin: "off" },
      choices: [
        {
          id: "zero-vs-ninety",
          text: "At θ = 0° (or 180°) for Proper Euler Z–X'–Z'', and at Pitch β = ±90° for Tait–Bryan Z–Y'–X''.",
        },
        {
          id: "ninety-both",
          text: "At 90° for every Euler sequence, regardless of whether the 1st and 3rd axes repeat.",
        },
        {
          id: "never-zxz",
          text: "Only Tait–Bryan angles suffer gimbal lock; Proper Euler Z–X'–Z'' is nonsingular everywhere.",
        },
      ],
      correctId: "zero-vs-ninety",
      explanation:
        "In Z–X'–Z'', the 1st and 3rd rotations are both about local Z axes, so they start parallel when θ = 0° (only φ + ψ is determined!). Tait–Bryan Z–Y'–X'' shifts that coordinate singularity away from horizontal flight to vertical pitch β = ±90°, where Z and X'' align—no 3-angle chart on SO(3) can remove the singularity globally.",
    },
  ],

  notes: [
    {
      heading: "Intrinsic vs. Extrinsic Rotations",
      paragraphs: [
        "Every rigid-body orientation in SO(3) has 3 degrees of freedom (9 direction cosines minus 6 orthonormality constraints RᵀR = I). An intrinsic sequence C–B'–A'' about body-carried axes produces the exact same final matrix R as the reversed extrinsic sequence A–B–C about fixed space axes.",
      ],
      equationLatex:
        "\\boldsymbol{\\omega} = \\dot{\\phi}\\,\\hat{\\mathbf{Z}} + \\dot{\\theta}\\,\\hat{\\mathbf{N}} + \\dot{\\psi}\\,\\hat{\\mathbf{e}}_3",
    },
  ],
});
