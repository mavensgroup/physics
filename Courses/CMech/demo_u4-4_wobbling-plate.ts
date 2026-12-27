import { applyMat3, mulMat3, rotX, rotZ, type Mat3, type Vec3 } from "../../src/physics/linalg3d";
import { defineLab, type Scene3DItem, type SketchLayer, type ViewDescriptor } from "../../src/studio/types";

type PlateParams = {
  ratio: number;
  tiltDeg: number;
  spin: number;
};

interface PlateState {
  t: number;
  phi: number;
  psi: number;
  wobbleRevs: ReadonlyArray<readonly [number, number]>;
  spinRevs: ReadonlyArray<readonly [number, number]>;
}

interface ConeKinematics {
  thetaRad: number;
  phiDot: number;
  psiDot: number;
  omegaB: number;
  alphaRad: number;
  spaceConeDeg: number;
  omegaSpace: Vec3;
  turn: Mat3;
}

function kinematics(q: PlateParams, phi: number, psi: number): ConeKinematics {
  const thetaRad = (q.tiltDeg * Math.PI) / 180;
  const r = q.ratio; // I_3 / I_1 (<= 2 by triangle inequality)
  const phiDot = (r * q.spin) / Math.cos(thetaRad);
  const omegaB = (r - 1) * q.spin;
  const psiDot = -omegaB;

  // Goldstein Z-X'-Z'': turn = rotZ(φ) · rotX(θ) · rotZ(ψ) carries body vectors to space (with L along +Z).
  const rPhiTheta = mulMat3(rotZ(phi), rotX(thetaRad));
  const turn = mulMat3(rPhiTheta, rotZ(psi));
  const e3 = applyMat3(rPhiTheta, [0, 0, 1]);

  // Since θ̇ = 0, exact angular velocity in space is ω = φ̇ Ẑ + ψ̇ e_3.
  const omegaSpace: Vec3 = [psiDot * e3[0], psiDot * e3[1], phiDot + psiDot * e3[2]];
  const omegaMag = Math.hypot(omegaSpace[0], omegaSpace[1], omegaSpace[2]);
  const cosGamma = omegaMag > 1e-9 ? Math.max(-1, Math.min(1, omegaSpace[2] / omegaMag)) : 1;
  const spaceConeDeg = (Math.acos(cosGamma) * 180) / Math.PI;
  const alphaRad = Math.atan(r * Math.tan(thetaRad));

  return { thetaRad, phiDot, psiDot, omegaB, alphaRad, spaceConeDeg, omegaSpace, turn };
}

function coneItems(
  axisUnit: Vec3,
  halfAngleRad: number,
  maxHeight: number,
  tone: "reference" | "secondary",
  dashed: boolean,
): Scene3DItem[] {
  if (halfAngleRad < 1e-3 || halfAngleRad > Math.PI / 2 - 0.03) return [];
  const tanHalf = Math.tan(halfAngleRad);
  const height = Math.min(maxHeight, 1.08 / Math.max(0.35, tanHalf));
  const trial: Vec3 = Math.abs(axisUnit[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0];
  const ux0 = axisUnit[1] * trial[2] - axisUnit[2] * trial[1];
  const uy0 = axisUnit[2] * trial[0] - axisUnit[0] * trial[2];
  const uz0 = axisUnit[0] * trial[1] - axisUnit[1] * trial[0];
  const uLen = Math.hypot(ux0, uy0, uz0);
  const u: Vec3 = [ux0 / uLen, uy0 / uLen, uz0 / uLen];
  const v: Vec3 = [
    axisUnit[1] * u[2] - axisUnit[2] * u[1],
    axisUnit[2] * u[0] - axisUnit[0] * u[2],
    axisUnit[0] * u[1] - axisUnit[1] * u[0],
  ];

  const rad = height * tanHalf;
  const dashProp = dashed ? ({ style: "dashed" } as const) : ({ style: "solid" } as const);
  const rim: Vec3[] = [];
  const items: Scene3DItem[] = [];
  for (let i = 0; i <= 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const pt: Vec3 = [
      height * axisUnit[0] + rad * (ca * u[0] + sa * v[0]),
      height * axisUnit[1] + rad * (ca * u[1] + sa * v[1]),
      height * axisUnit[2] + rad * (ca * u[2] + sa * v[2]),
    ];
    rim.push(pt);
    if (i % 15 === 0 && i < 60) {
      items.push({ type: "curve3d", points: [[0, 0, 0], pt], tone, ...dashProp, emphasis: "faint" });
    }
  }
  items.push({ type: "curve3d", points: rim, tone, ...dashProp, emphasis: "normal" });
  return items;
}

function buildSketch(): ReadonlyArray<SketchLayer> {
  const outerRim: Array<readonly [number, number]> = [];
  const innerRim: Array<readonly [number, number]> = [];
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    outerRim.push([-0.15 + 0.85 * Math.cos(a), 0.72 + 0.22 * Math.sin(a)]);
    innerRim.push([0.36 * Math.cos(a), 0.78 + 0.1 * Math.sin(a)]);
  }
  return [
    { role: "secondary", points: outerRim },
    { role: "primary", points: innerRim },
    {
      role: "accent",
      points: [
        [0, 0],
        [-0.36, 0.78],
      ],
    },
  ];
}

export default defineLab<PlateParams, PlateState>({
  id: "wobbling-plate-cones",
  kind: "demo",
  unit: "Chapter 4.5 · Torque-Free Symmetric Top",
  title: "The Wobbling Plate: Rolling Space and Body Cones",
  subtitle:
    "Compare torque-free precession of a flat plate (I_3 > I_1) and a long body (I_3 < I_1) as the body cone rolls without slipping on the space cone.",
  tags: ["Space Cone & Body Cone", "Feynman Plate", "Torque-Free Precession"],
  sketch: buildSketch,
  lenses: [
    { id: "revolutions", label: "2 : 1 Check · Wobble vs Spin" },
    { id: "cones", label: "Rates & Cone Angles · Bars" },
  ],
  steps: [
    {
      id: "feynman-thin-plate",
      title: "1. Feynman's Thin Flat Plate (I_3/I_1 = 2, Small Tilt)",
      prose:
        "By the perpendicular-axis theorem, any thin symmetric plate has I_3 = 2I_1. At a slight tilt θ = 10° and spin ω_3 = 2.0 rad/s, watch the emblem spoke on the rim and the revolution plot on the right: the wobble φ̇ = (I_3/I_1) ω_3 / cos θ ≈ 2.03 ω_3 goes round twice as fast as the plate spins.",
      equationLatex:
        "I_3 = 2I_1,\\; \\theta \\ll 1 \\implies \\dot{\\phi} = \\frac{I_3\\omega_3}{I_1\\cos\\theta} \\approx 2\\omega_3",
      patch: { ratio: 2.0, tiltDeg: 10, spin: 2.0 },
    },
    {
      id: "oblate-interior-rolling",
      title: "2. Oblate Discus at Larger Tilt: Interior Rolling",
      prose:
        "Tilt the flat plate to θ = 30° so both cones open wide. Because I_3 > I_1, tan α = (I_3/I_1) tan θ > tan θ: the fixed angular momentum L lies between the symmetry axis e_3 and the instantaneous rotation axis ω. The wider body cone wraps around the narrower space cone and rolls on it along their line of contact ω.",
      equationLatex:
        "\\tan\\alpha = \\frac{I_3}{I_1}\\tan\\theta > \\tan\\theta \\quad (\\text{oblate: } \\mathbf{L} \\text{ between } \\hat{\\mathbf{e}}_3 \\text{ and } \\boldsymbol{\\omega})",
      patch: { ratio: 2.0, tiltDeg: 30, spin: 2.0 },
    },
    {
      id: "spherical-no-wobble",
      title: "3. Spherical Top (I_3/I_1 = 1): Cones Collapse",
      prose:
        "Shrink I_3/I_1 to 1.0 (as for a uniform cube or cylinder of height √3 R). Now Ω_b = ((I_3 − I_1)/I_1) ω_3 = 0: ω points straight along L, the space cone shrinks to a single line, and the body rotates steadily about a fixed space axis and ω keeps its place in the body.",
      equationLatex:
        "I_3 = I_1 \\implies \\Omega_b = \\frac{I_3 - I_1}{I_1}\\omega_3 = 0, \\qquad \\mathbf{L} = I_1\\boldsymbol{\\omega}",
      patch: { ratio: 1.0, tiltDeg: 25, spin: 2.0 },
    },
    {
      id: "prolate-exterior-rolling",
      title: "4. Long Prolate Body (I_3/I_1 = 0.5): Exterior Rolling",
      prose:
        "Stretch the body into a prolate cigar with I_3/I_1 = 0.5 at θ = 30°. Now tan α = ½ tan θ < tan θ: ω lies between L and e_3, so the body cone rolls around the outside of the space cone, and the wobble in space is slower than the spin (φ̇ ≈ 0.58 ω_3).",
      equationLatex:
        "\\tan\\alpha = \\frac{I_3}{I_1}\\tan\\theta < \\tan\\theta \\quad (\\text{prolate: } \\boldsymbol{\\omega} \\text{ between } \\mathbf{L} \\text{ and } \\hat{\\mathbf{e}}_3)",
      patch: { ratio: 0.5, tiltDeg: 30, spin: 2.0 },
    },
  ],
  defaultParams: {
    ratio: 2.0,
    tiltDeg: 10,
    spin: 2.0,
  },
  controls: [
    {
      kind: "slider",
      key: "ratio",
      label: "Moment ratio I_3 / I_1",
      min: 0.2,
      max: 2.0,
      step: 0.1,
      digits: 1,
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "tiltDeg",
      label: "Tilt angle θ = ∠(L, e_3)",
      unit: "°",
      min: 5,
      max: 60,
      step: 5,
      digits: 0,
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "spin",
      label: "Spin component ω_3",
      unit: "rad/s",
      min: 1.0,
      max: 5.0,
      step: 0.5,
      digits: 1,
      resetsSimulation: true,
    },
  ],
  dt: 0.01,
  stepsPerFrame: 2,

  init() {
    return {
      t: 0,
      phi: 0,
      psi: 0,
      wobbleRevs: [[0, 0]],
      spinRevs: [[0, 0]],
    };
  },

  step(s, q, dt) {
    const k = kinematics(q, s.phi, s.psi);
    const phi = s.phi + k.phiDot * dt;
    const psi = s.psi + k.psiDot * dt;
    const t = s.t + dt;

    const wobRev = phi / (2 * Math.PI);
    const spRev = (q.spin * t) / (2 * Math.PI);
    const cap = 1000;
    const wobbleRevs =
      s.wobbleRevs.length >= cap
        ? [...s.wobbleRevs.slice(s.wobbleRevs.length - cap + 1), [t, wobRev] as const]
        : [...s.wobbleRevs, [t, wobRev] as const];
    const spinRevs =
      s.spinRevs.length >= cap
        ? [...s.spinRevs.slice(s.spinRevs.length - cap + 1), [t, spRev] as const]
        : [...s.spinRevs, [t, spRev] as const];

    return { t, phi, psi, wobbleRevs, spinRevs };
  },

  views(s, q, lens) {
    const k = kinematics(q, s.phi, s.psi);
    const e3 = applyMat3(k.turn, [0, 0, 1]);
    const wMag = Math.max(1e-9, Math.hypot(k.omegaSpace[0], k.omegaSpace[1], k.omegaSpace[2]));
    const wUnit: Vec3 = [k.omegaSpace[0] / wMag, k.omegaSpace[1] / wMag, k.omegaSpace[2] / wMag];

    // Match cylinder aspect ratio to I_3 / I_1: for a uniform cylinder I_3/I_1 = 6 / (3 + (h/R)²), so (h/R)² = 6/r - 3.
    const hOverR = Math.sqrt(Math.max(0, 6 / q.ratio - 3));
    const cylRad = Math.min(0.82, 0.85 / Math.sqrt(1 + 0.18 * hOverR * hOverR));
    const halfH = Math.max(0.03, 0.5 * cylRad * hOverR);

    const topRim: Vec3[] = [];
    const botRim: Vec3[] = [];
    const pillars: Scene3DItem[] = [];
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const ptTop = applyMat3(k.turn, [cylRad * Math.cos(a), cylRad * Math.sin(a), halfH]);
      const ptBot = applyMat3(k.turn, [cylRad * Math.cos(a), cylRad * Math.sin(a), -halfH]);
      topRim.push(ptTop);
      botRim.push(ptBot);
      if (i % 12 === 0 && i < 48) {
        pillars.push({ type: "curve3d", points: [ptBot, ptTop], tone: "neutral", emphasis: "faint" });
      }
    }
    const emblemSpoke: Vec3[] = [
      applyMat3(k.turn, [0, 0, halfH]),
      applyMat3(k.turn, [cylRad, 0, halfH]),
    ];

    const spaceConeAngle = (k.spaceConeDeg * Math.PI) / 180;
    const coneH = 0.92;
    const items3d: Scene3DItem[] = [
      ...coneItems([0, 0, 1], spaceConeAngle, coneH, "reference", true),
      ...coneItems(e3, k.alphaRad, coneH, "secondary", false),
      { type: "curve3d", points: botRim, tone: "neutral", emphasis: "faint" },
      { type: "curve3d", points: topRim, tone: "neutral", emphasis: "normal" },
      ...pillars,
      { type: "curve3d", points: emblemSpoke, tone: "primary", emphasis: "strong", label: "emblem" },
      { type: "vector3d", from: [0, 0, 0], to: [0, 0, 1.25], tone: "potential", label: "L" },
      { type: "vector3d", from: [0, 0, 0], to: [1.12 * e3[0], 1.12 * e3[1], 1.12 * e3[2]], tone: "secondary", label: "e_3" },
      { type: "vector3d", from: [0, 0, 0], to: [1.18 * wUnit[0], 1.18 * wUnit[1], 1.18 * wUnit[2]], tone: "force", label: "ω" },
    ];

    const sceneView: ViewDescriptor = {
      kind: "scene3d",
      id: "rolling-cones-3d",
      title: "Rolling Space Cone (Dashed) and Body Cone (Solid)",
      caption: "Body cone around e_3 rolls without slipping on the space cone around L along their common generator ω",
      extent: 1.42,
      items: items3d,
    };

    if (lens === "cones") {
      const alphaDeg = (k.alphaRad * 180) / Math.PI;
      return [
        sceneView,
        {
          kind: "bars",
          id: "cone-rates-bars",
          title: "Precession Rates and Cone Half-Angles",
          caption: "φ̇/ω_3 = (I_3/I_1) / cos θ sets the wobble-to-spin ratio in space",
          range: [-6, 15],
          unit: "rad/s",
          bars: [
            { label: "Spin component ω_3", value: q.spin, tone: "secondary" },
            {
              label: "Space wobble rate φ̇ = L / I_1",
              value: k.phiDot,
              detail: `Ratio φ̇ / ω_3 = ${(k.phiDot / q.spin).toFixed(3)}`,
              tone: "primary",
            },
            {
              label: "Body-frame cone rate Ω_b",
              value: k.omegaB,
              detail: `Body cone half-angle α = ${alphaDeg.toFixed(1)}°, space cone half-angle = ${k.spaceConeDeg.toFixed(1)}°`,
              tone: "reference",
            },
          ],
        },
      ];
    }

    const tEnd = Math.max(8, s.t);
    const tStart = tEnd - 8;
    const yBottom = Math.max(0, ((q.spin * tStart) / (2 * Math.PI)) * Math.min(0.4, q.ratio));
    const yTop = Math.max(3, (k.phiDot * tEnd) / (2 * Math.PI) + 0.5);

    return [
      sceneView,
      {
        kind: "plot2d",
        id: "wobble-vs-spin",
        title: "Cumulative Turns: Wobble φ/2π vs. Spin ω_3 t/2π",
        caption: "For a thin flat plate (I_3/I_1 = 2) at small tilt, the wobble line climbs twice as fast as the spin line",
        domain: { x: [tStart, tEnd], y: [yBottom, yTop] },
        axisLabels: { x: "t (s)", y: "Revolutions" },
        series: [
          { label: "Wobble φ / 2π", points: s.wobbleRevs, tone: "primary" },
          { label: "Spin ω_3 t / 2π", points: s.spinRevs, tone: "secondary", style: "dashed" },
        ],
      },
    ];
  },

  meters(_s, q) {
    const k = kinematics(q, 0, 0);
    const alphaDeg = (k.alphaRad * 180) / Math.PI;
    return [
      { id: "ratio-rate", label: "Wobble / spin (φ̇/ω_3)", value: (k.phiDot / q.spin).toFixed(3) },
      { id: "phidot", label: "Space wobble φ̇", value: k.phiDot.toFixed(2), unit: "rad/s" },
      { id: "omegab", label: "Body cone rate Ω_b", value: k.omegaB.toFixed(2), unit: "rad/s" },
      { id: "cones", label: "Cones (space, body)", value: `${k.spaceConeDeg.toFixed(1)}°, ${alphaDeg.toFixed(1)}°` },
    ];
  },

  challenges: [
    {
      id: "feynman-plate-ratio",
      kicker: "Concept Check · Feynman's Cafeteria Plate",
      question:
        "A thin uniform circular dinner plate (I_3 = 2I_1) is tossed spinning into the air with a slight wobble (θ ≪ 1) and no external torque. How many times does the axis wobble around in space while the emblem printed on the plate completes one full turn?",
      mathLatex:
        "\\dot{\\phi} = \\frac{I_3\\omega_3}{I_1\\cos\\theta}, \\qquad I_3 = I_1 + I_2 = 2I_1",
      setupPatch: { ratio: 2.0, tiltDeg: 5, spin: 2.0 },
      choices: [
        {
          id: "half",
          text: "Half a wobble per spin (the emblem goes round twice per wobble).",
        },
        {
          id: "one",
          text: "Exactly one wobble per spin, because no external torque acts on the plate.",
        },
        {
          id: "two",
          text: "Two full wobbles per spin (φ̇ ≈ 2ω_3).",
        },
      ],
      correctId: "two",
      explanation:
        "For any thin symmetric lamina, the perpendicular-axis theorem gives I_3 = 2I_1. Putting cos θ ≈ 1 into φ̇ = (I_3/I_1) ω_3 / cos θ yields φ̇ ≈ 2ω_3: the wobble goes round twice as fast as the plate spins (the reverse of the 1 : 2 recollection in Feynman's anecdote).",
    },
  ],

  notes: [
    {
      heading: "Body Cone and Space Cone Without Differential Equations",
      paragraphs: [
        "With no torque, L is fixed in space and T_rot is constant. For a symmetric top (I_1 = I_2 ≠ I_3), Euler's third equation freezes ω_3 = const, so L_3 = I_3 ω_3 = L cos θ fixes a constant tilt θ between e_3 and L.",
        "Since L = I_1 ω + (I_3 − I_1)ω_3 e_3, the three vectors L, e_3 and ω are always coplanar, and the body cone (half-angle α around e_3) rolls without slipping on the space cone (around L) along ω.",
      ],
      equationLatex:
        "\\dot{\\phi} = \\frac{L}{I_1} = \\frac{I_3\\omega_3}{I_1\\cos\\theta}, \\qquad \\Omega_b = \\frac{I_3 - I_1}{I_1}\\omega_3, \\qquad \\tan\\alpha = \\frac{I_3}{I_1}\\tan\\theta",
    },
  ],
});
