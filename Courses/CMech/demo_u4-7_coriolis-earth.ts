import { defineLab, type Scene2DItem, type SketchLayer, type ViewDescriptor } from "../../src/studio/types";

type CoriolisParams = {
  experiment: string;
  latDeg: number;
  height: number;
  exag: number;
};

interface CoriolisState {
  t: number;
  // Drop state in local East-North-Up (x, y, z) and velocities (vx, vy, vz)
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  landed: boolean;
  landHold: number;
  dropTrailGround: ReadonlyArray<readonly [number, number]>;
  dropTrailSpace: ReadonlyArray<readonly [number, number]>;
  driftHistory: ReadonlyArray<readonly [number, number]>;
  // Foucault horizontal (x, y) in ground frame and inertial space frame
  foucaultGround: ReadonlyArray<readonly [number, number]>;
  foucaultSpace: ReadonlyArray<readonly [number, number]>;
}

const G = 9.8;
const OMEGA_EARTH = 7.292115e-5; // rad/s (one turn per 23 h 56 min 4 s sidereal day)
const VIS_EARTH_R = 140; // schematic latitude-circle radius in metres for the space cross-section

function spaceDropPoint(xEast: number, zUp: number, omegaCosLat: number, t: number): readonly [number, number] {
  // Local latitude circle of schematic radius R_vis turning anticlockwise (looking from South to North, +X East, +Y toward axis).
  const r = VIS_EARTH_R + zUp;
  const phi = omegaCosLat * t + xEast / Math.max(10, r);
  return [r * Math.sin(phi), r * Math.cos(phi) - VIS_EARTH_R];
}

function buildSketch(): ReadonlyArray<SketchLayer> {
  const rosette: Array<readonly [number, number]> = [];
  for (let i = 0; i <= 180; i++) {
    const t = (i / 180) * Math.PI * 5;
    const r = Math.cos(t);
    const a = -0.22 * t;
    rosette.push([r * Math.cos(a), r * Math.sin(a)]);
  }
  return [
    { role: "primary", points: rosette },
    {
      role: "accent",
      points: [
        [-1, 0],
        [1, 0],
      ],
    },
  ];
}

export default defineLab<CoriolisParams, CoriolisState>({
  id: "coriolis-rotating-earth",
  kind: "exercise",
  unit: "Chapter 4.7 · Dynamics in a Rotating Frame",
  title: "Coriolis Deflection on the Rotating Earth",
  subtitle:
    "Compare a stone dropped from a tower and Foucault's pendulum as seen from the ground and from space, across both Northern and Southern Hemispheres.",
  tags: ["Coriolis Force", "Eastward Deflection", "Foucault Pendulum", "Rotating Frame"],
  sketch: buildSketch,
  lenses: [
    { id: "space", label: "Ground vs. Space View" },
    { id: "theory", label: "Formula Check" },
  ],
  defaultParams: {
    experiment: "drop",
    latDeg: 45,
    height: 100,
    exag: 400,
  },
  controls: [
    {
      kind: "segmented",
      key: "experiment",
      label: "Experiment",
      options: [
        { value: "drop", label: "Dropped stone (tower h)" },
        { value: "foucault", label: "Foucault pendulum (cable h)" },
      ],
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "latDeg",
      label: "Latitude λ (−S / +N)",
      unit: "°",
      min: -90,
      max: 90,
      step: 5,
      digits: 0,
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "height",
      label: "Height / cable length h",
      unit: "m",
      min: 40,
      max: 160,
      step: 20,
      digits: 0,
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "exag",
      label: "Spin exaggeration ×Ω_⊕",
      unit: "×",
      min: 50,
      max: 800,
      step: 50,
      digits: 0,
      resetsSimulation: true,
    },
  ],
  presets: [
    { label: "Stone drop · 45° N (100 m)", patch: { experiment: "drop", latDeg: 45, height: 100, exag: 400 } },
    { label: "Stone drop · 45° S (same East drift)", patch: { experiment: "drop", latDeg: -45, height: 100, exag: 400 } },
    { label: "Foucault · 45° N (clockwise)", patch: { experiment: "foucault", latDeg: 45, height: 60, exag: 600 } },
    { label: "Foucault · 45° S (anticlockwise)", patch: { experiment: "foucault", latDeg: -45, height: 60, exag: 600 } },
    { label: "Foucault · Equator 0° (no turn)", patch: { experiment: "foucault", latDeg: 0, height: 60, exag: 600 } },
  ],
  dt: 0.005,
  stepsPerFrame: 4,

  init(q) {
    if (q.experiment === "foucault") {
      return {
        t: 0,
        x: 1.0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        landed: false,
        landHold: 0,
        dropTrailGround: [],
        dropTrailSpace: [],
        driftHistory: [],
        foucaultGround: [[1.0, 0]],
        foucaultSpace: [[1.0, 0]],
      };
    }
    const pSpace = spaceDropPoint(0, q.height, 0, 0);
    return {
      t: 0,
      x: 0,
      y: 0,
      z: q.height,
      vx: 0,
      vy: 0,
      vz: 0,
      landed: false,
      landHold: 0,
      dropTrailGround: [[0, q.height]],
      dropTrailSpace: [pSpace],
      driftHistory: [[0, 0]],
      foucaultGround: [],
      foucaultSpace: [],
    };
  },

  step(s, q, dt) {
    const lat = (q.latDeg * Math.PI) / 180;
    const omega = q.exag * OMEGA_EARTH;
    const omegaY = omega * Math.cos(lat);
    const omegaZ = omega * Math.sin(lat);

    if (q.experiment === "foucault") {
      const w0Sq = G / q.height;
      const deriv = (px: number, py: number, pvx: number, pvy: number) => ({
        dx: pvx,
        dy: pvy,
        dvx: 2 * omegaZ * pvy - w0Sq * px,
        dvy: -2 * omegaZ * pvx - w0Sq * py,
      });

      const k1 = deriv(s.x, s.y, s.vx, s.vy);
      const k2 = deriv(
        s.x + 0.5 * dt * k1.dx,
        s.y + 0.5 * dt * k1.dy,
        s.vx + 0.5 * dt * k1.dvx,
        s.vy + 0.5 * dt * k1.dvy,
      );
      const k3 = deriv(
        s.x + 0.5 * dt * k2.dx,
        s.y + 0.5 * dt * k2.dy,
        s.vx + 0.5 * dt * k2.dvx,
        s.vy + 0.5 * dt * k2.dvy,
      );
      const k4 = deriv(
        s.x + dt * k3.dx,
        s.y + dt * k3.dy,
        s.vx + dt * k3.dvx,
        s.vy + dt * k3.dvy,
      );

      const x = s.x + (dt / 6) * (k1.dx + 2 * k2.dx + 2 * k3.dx + k4.dx);
      const y = s.y + (dt / 6) * (k1.dy + 2 * k2.dy + 2 * k3.dy + k4.dy);
      const vx = s.vx + (dt / 6) * (k1.dvx + 2 * k2.dvx + 2 * k3.dvx + k4.dvx);
      const vy = s.vy + (dt / 6) * (k1.dvy + 2 * k2.dvy + 2 * k3.dvy + k4.dvy);
      const t = s.t + dt;

      // Rotate ground coordinates forward by +(Ω sin λ) t into the local inertial horizontal plane.
      const rot = omegaZ * t;
      const sx = x * Math.cos(rot) - y * Math.sin(rot);
      const sy = x * Math.sin(rot) + y * Math.cos(rot);

      const cap = 2200;
      const foucaultGround =
        s.foucaultGround.length >= cap
          ? [...s.foucaultGround.slice(s.foucaultGround.length - cap + 1), [x, y] as const]
          : [...s.foucaultGround, [x, y] as const];
      const foucaultSpace =
        s.foucaultSpace.length >= cap
          ? [...s.foucaultSpace.slice(s.foucaultSpace.length - cap + 1), [sx, sy] as const]
          : [...s.foucaultSpace, [sx, sy] as const];

      return { ...s, t, x, y, vx, vy, foucaultGround, foucaultSpace };
    }

    if (s.landed) {
      const nextHold = s.landHold + dt;
      if (nextHold < 1.6) {
        return { ...s, landHold: nextHold };
      }
      const pReset = spaceDropPoint(0, q.height, 0, 0);
      return {
        ...s,
        t: 0,
        x: 0,
        y: 0,
        z: q.height,
        vx: 0,
        vy: 0,
        vz: 0,
        landed: false,
        landHold: 0,
        dropTrailGround: [[0, q.height]],
        dropTrailSpace: [pReset],
        driftHistory: [[0, 0]],
      };
    }

    // Exact 3D Coriolis + local plumb-line gravity a_R = (0, 0, -g) - 2 Ω × v_R in East-North-Up.
    const derivDrop = (vx: number, vy: number, vz: number) => ({
      dx: vx,
      dy: vy,
      dz: vz,
      dvx: 2 * (omegaZ * vy - omegaY * vz),
      dvy: -2 * omegaZ * vx,
      dvz: -G + 2 * omegaY * vx,
    });

    const k1 = derivDrop(s.vx, s.vy, s.vz);
    const k2 = derivDrop(s.vx + 0.5 * dt * k1.dvx, s.vy + 0.5 * dt * k1.dvy, s.vz + 0.5 * dt * k1.dvz);
    const k3 = derivDrop(s.vx + 0.5 * dt * k2.dvx, s.vy + 0.5 * dt * k2.dvy, s.vz + 0.5 * dt * k2.dvz);
    const k4 = derivDrop(s.vx + dt * k3.dvx, s.vy + dt * k3.dvy, s.vz + dt * k3.dvz);

    let x = s.x + (dt / 6) * (k1.dx + 2 * k2.dx + 2 * k3.dx + k4.dx);
    let y = s.y + (dt / 6) * (k1.dy + 2 * k2.dy + 2 * k3.dy + k4.dy);
    let z = s.z + (dt / 6) * (k1.dz + 2 * k2.dz + 2 * k3.dz + k4.dz);
    let vx = s.vx + (dt / 6) * (k1.dvx + 2 * k2.dvx + 2 * k3.dvx + k4.dvx);
    let vy = s.vy + (dt / 6) * (k1.dvy + 2 * k2.dvy + 2 * k3.dvy + k4.dvy);
    let vz = s.vz + (dt / 6) * (k1.dvz + 2 * k2.dvz + 2 * k3.dvz + k4.dvz);
    let t = s.t + dt;
    let landed = false;

    if (z <= 0) {
      const frac = s.z / Math.max(1e-9, s.z - z);
      t = s.t + frac * dt;
      x = s.x + frac * (x - s.x);
      y = s.y + frac * (y - s.y);
      z = 0;
      vx = 0;
      vy = 0;
      vz = 0;
      landed = true;
    }

    const pSpace = spaceDropPoint(x, z, omegaY, t);
    return {
      ...s,
      t,
      x,
      y,
      z,
      vx,
      vy,
      vz,
      landed,
      dropTrailGround: [...s.dropTrailGround, [x, z]],
      dropTrailSpace: [...s.dropTrailSpace, pSpace],
      driftHistory: [...s.driftHistory, [t, x]],
    };
  },

  data: {
    columns: ["t (s)", "x east (m)", "y north (m)", "z up (m)"],
    row: (s) => (s.landHold > 0 ? undefined : [s.t, s.x, s.y, s.z]),
  },

  views(s, q, lens) {
    const lat = (q.latDeg * Math.PI) / 180;
    const omega = q.exag * OMEGA_EARTH;
    const omegaY = omega * Math.cos(lat);
    const omegaZ = omega * Math.sin(lat);

    if (q.experiment === "foucault") {
      const alpha = -omegaZ * s.t;
      const lineDir: readonly [number, number] = [Math.cos(alpha), Math.sin(alpha)];
      const groundView: ViewDescriptor = {
        kind: "scene2d",
        id: "foucault-ground",
        title: "From the Ground: Museum Floor (East x, North y)",
        caption: "Earth's rotation rate Ω_⊕ is exaggerated by the chosen multiplier · Dashed line turns at −Ω sin λ",
        domain: { x: [-1.25, 1.25], y: [-1.25, 1.25] },
        axisLabels: { x: "East x (m)", y: "North y (m)" },
        items: [
          {
            type: "curve",
            points: [
              [-1.12 * lineDir[0], -1.12 * lineDir[1]],
              [1.12 * lineDir[0], 1.12 * lineDir[1]],
            ],
            tone: "reference",
            style: "dashed",
            emphasis: "faint",
            label: "swing plane",
          },
          { type: "curve", points: s.foucaultGround, tone: "primary" },
          { type: "body", at: [s.x, s.y], tone: "primary", size: "md", label: "bob" },
        ],
      };

      if (lens === "theory") {
        const periodPts: Array<readonly [number, number]> = [];
        for (let deg = 5; deg <= 90; deg += 2) {
          periodPts.push([deg, 24 / Math.sin((deg * Math.PI) / 180)]);
        }
        const absLat = Math.abs(q.latDeg);
        const markerList =
          absLat >= 5
            ? [{ at: [absLat, 24 / Math.sin((absLat * Math.PI) / 180)] as const, tone: "force" as const }]
            : [];
        return [
          groundView,
          {
            kind: "plot2d",
            id: "foucault-period-curve",
            title: "Real-Earth Foucault Period T = 24 h / |sin λ|",
            caption: "24 sidereal hours at the poles (90°), 33.9 h at 45°, and infinite on the Equator (0°)",
            domain: { x: [0, 90], y: [0, 280] },
            axisLabels: { x: "|Latitude λ| (°)", y: "Period (sidereal hours)" },
            series: [{ label: "24 h / |sin λ|", points: periodPts, tone: "potential" }],
            markers: markerList,
          },
        ];
      }

      const rot = omegaZ * s.t;
      const eastInSpace: readonly [number, number] = [1.08 * Math.cos(rot), 1.08 * Math.sin(rot)];
      const northInSpace: readonly [number, number] = [-1.08 * Math.sin(rot), 1.08 * Math.cos(rot)];
      const lastSpace = s.foucaultSpace[s.foucaultSpace.length - 1] ?? ([1, 0] as const);

      return [
        groundView,
        {
          kind: "scene2d",
          id: "foucault-space",
          title: "From Space: Inertial Tangent Plane",
          caption: "Spin rate Ω_⊕ exaggerated · In space the swing stays fixed while the museum floor (East, North) turns beneath it",
          domain: { x: [-1.25, 1.25], y: [-1.25, 1.25] },
          axisLabels: { x: "X_space (m)", y: "Y_space (m)" },
          items: [
            { type: "vector", from: [0, 0], to: eastInSpace, tone: "secondary", style: "dashed", label: "East" },
            { type: "vector", from: [0, 0], to: northInSpace, tone: "muted", style: "dashed", label: "North" },
            { type: "curve", points: s.foucaultSpace, tone: "primary" },
            { type: "body", at: lastSpace, tone: "primary", size: "md", label: "bob" },
          ],
        },
      ];
    }

    // Dropped stone views
    const fCorX = -2 * omegaY * s.vz;
    const groundItems: Scene2DItem[] = [
      {
        type: "curve",
        points: [
          [-25, 0],
          [55, 0],
        ],
        tone: "muted",
      },
      {
        type: "curve",
        points: [
          [0, 0],
          [0, q.height],
        ],
        tone: "neutral",
        emphasis: "strong",
        label: "tower",
      },
      { type: "curve", points: s.dropTrailGround, tone: "primary", emphasis: "strong" },
      ...(s.landed
        ? []
        : [
            {
              type: "vector" as const,
              from: [s.x, s.z] as const,
              to: [s.x + fCorX * 2.5, s.z] as const,
              tone: "force" as const,
              label: "F_Cor",
            },
          ]),
      { type: "body", at: [s.x, s.z], tone: "primary", size: "md", label: "stone" },
    ];

    const groundDropView: ViewDescriptor = {
      kind: "scene2d",
      id: "drop-ground",
      title: "From the Ground: Tower Frame (East x, Up z)",
      caption: "Earth's spin Ω_⊕ is exaggerated so the eastward Coriolis drift Δx is visible at tower scale",
      domain: { x: [-25, 55], y: [-12, 175] },
      axisLabels: { x: "East x (m)", y: "Height z (m)" },
      items: groundItems,
    };

    if (lens === "theory") {
      const tf = Math.sqrt((2 * q.height) / G);
      const cubicPts: Array<readonly [number, number]> = [];
      for (let i = 0; i <= 60; i++) {
        const tau = (i / 60) * tf;
        cubicPts.push([tau, (1 / 3) * omega * G * tau * tau * tau * Math.cos(lat)]);
      }
      const xMax = Math.max(2, (1 / 3) * omega * G * tf * tf * tf + 2);
      return [
        groundDropView,
        {
          kind: "plot2d",
          id: "drop-cubic-check",
          title: "Eastward Drift x(t) vs. Perturbative Law ⅓Ωgt³cos λ",
          caption: "Exaggerated Ω = multiplier × Ω_⊕ · Simulated curve overlaid on ⅓Ωgt³cos λ",
          domain: { x: [0, tf * 1.05], y: [-1, xMax] },
          axisLabels: { x: "Fall time t (s)", y: "Eastward drift x (m)" },
          series: [
            { label: "⅓Ωgt³cos λ", points: cubicPts, tone: "reference", style: "dashed" },
            { label: "Simulated x(t)", points: s.driftHistory, tone: "primary" },
          ],
          markers: [{ at: [s.t, s.x], tone: "primary" }],
        },
      ];
    }

    // Space view of the rotating tower on a schematic latitude arc of radius VIS_EARTH_R.
    const arcPts: Array<readonly [number, number]> = [];
    for (let deg = -35; deg <= 45; deg += 2) {
      const a = (deg * Math.PI) / 180;
      arcPts.push([VIS_EARTH_R * Math.sin(a), VIS_EARTH_R * Math.cos(a) - VIS_EARTH_R]);
    }
    const baseNow = spaceDropPoint(0, 0, omegaY, s.t);
    const topNow = spaceDropPoint(0, q.height, omegaY, s.t);
    const stoneSpace = s.dropTrailSpace[s.dropTrailSpace.length - 1] ?? topNow;

    return [
      groundDropView,
      {
        kind: "scene2d",
        id: "drop-space",
        title: "From Space: Rotating Tower & Free-Falling Stone",
        caption: "Schematic Earth arc & exaggerated Ω · The tower top starts with extra eastward speed Ω(R+h)cos λ and outruns the foot",
        domain: { x: [-40, 145], y: [-45, 175] },
        axisLabels: { x: "X_space (m)", y: "Z_space (m)" },
        items: [
          { type: "curve", points: arcPts, tone: "muted", style: "dashed" },
          {
            type: "curve",
            points: [
              [0, 0],
              [0, q.height],
            ],
            tone: "muted",
            style: "dashed",
            emphasis: "faint",
          },
          { type: "curve", points: [baseNow, topNow], tone: "neutral", emphasis: "strong", label: "tower(t)" },
          { type: "curve", points: s.dropTrailSpace, tone: "primary", emphasis: "strong" },
          { type: "body", at: stoneSpace, tone: "primary", size: "md", label: "stone" },
        ],
      },
    ];
  },

  meters(s, q) {
    const lat = (q.latDeg * Math.PI) / 180;
    const omega = q.exag * OMEGA_EARTH;

    if (q.experiment === "foucault") {
      const sinLat = Math.sin(lat);
      const realHours = Math.abs(sinLat) < 1e-6 ? "∞ (no turn)" : `${(24 / Math.abs(sinLat)).toFixed(1)}`;
      const turnedDeg = ((-omega * sinLat * s.t) * 180) / Math.PI;
      const sense = Math.abs(sinLat) < 1e-6 ? "Fixed" : sinLat > 0 ? "Clockwise" : "Anticlockwise";
      return [
        { id: "time", label: "Time", value: s.t.toFixed(1), unit: "s" },
        { id: "turn", label: "Plane rotation (exag.)", value: turnedDeg.toFixed(1), unit: "°" },
        { id: "sense", label: "Sense on ground", value: sense },
        { id: "real-period", label: "Real-Earth Foucault T", value: realHours, unit: Math.abs(sinLat) < 1e-6 ? undefined : "sidereal h" },
      ];
    }

    const tf = Math.sqrt((2 * q.height) / G);
    const exactCubicNow = (1 / 3) * omega * G * s.t * s.t * s.t * Math.cos(lat);
    const realEarthCm = 100 * (1 / 3) * OMEGA_EARTH * G * tf * tf * tf * Math.cos(lat);

    return [
      { id: "time", label: "Fall time t", value: s.t.toFixed(2), unit: "s" },
      { id: "drift-sim", label: "Eastward drift (exag.)", value: s.x.toFixed(2), unit: "m" },
      { id: "drift-law", label: "⅓Ωgt³cos λ (exag.)", value: exactCubicNow.toFixed(2), unit: "m" },
      { id: "real-cm", label: "Real-Earth impact drift", value: realEarthCm.toFixed(2), unit: "cm" },
    ];
  },

  challenges: [
    {
      id: "dropped-stone-hemisphere",
      kicker: "Prediction 1 · Dropped Stone in the Southern Hemisphere",
      question:
        "In the Northern Hemisphere (λ = +45°), a stone dropped from rest at the top of a 100 m tower lands slightly East of the plumb line. If you repeat the exact same drop in the Southern Hemisphere at λ = −45°, which way does the stone drift?",
      mathLatex:
        "\\mathbf{F}_{\\text{Cor}} = -2m\\,\\boldsymbol{\\Omega}_\\oplus\\times\\mathbf{v}_{\\mathcal{R}}, \\qquad \\boldsymbol{\\Omega}_\\oplus = \\Omega_\\oplus(0,\\,\\cos\\lambda,\\,\\sin\\lambda)",
      setupPatch: { experiment: "drop", latDeg: -45, height: 100, exag: 400 },
      choices: [
        {
          id: "east-both",
          text: "Due East by the same distance, because cos λ is the same at ±45°.",
        },
        {
          id: "west-south",
          text: "Due West by the same distance, because the force changes sign at the Equator.",
        },
        {
          id: "southward",
          text: "Due South by the same distance, because the force points away from the Equator.",
        },
      ],
      correctId: "east-both",
      explanation:
        "For a downward velocity v_R = (0, 0, −gt), only the northward horizontal component Ω cos λ of Earth's spin contributes to −2Ω × v_R, giving +2Ωgt cos λ along +x (due East). Because cos(−45°) = cos(+45°), a dropped stone drifts East in both hemispheres — as seen immediately from space, where the tower top always moves eastward faster than the foot.",
    },
    {
      id: "foucault-latitude-dependence",
      kicker: "Prediction 2 · Foucault's Swing Across Latitudes",
      question:
        "How does the precession of Foucault's pendulum change when you move it from 45° N to the Equator (0°), and then to 45° S?",
      mathLatex:
        "\\dot{\\alpha} = -\\Omega_\\oplus\\sin\\lambda, \\qquad T_{\\text{Foucault}} = \\frac{24\\,\\text{sidereal hours}}{|\\sin\\lambda|}",
      setupPatch: { experiment: "foucault", latDeg: 0, height: 60, exag: 600 },
      choices: [
        {
          id: "fastest-equator",
          text: "It is fastest at the Equator, where the ground itself moves fastest.",
        },
        {
          id: "stops-and-reverses",
          text: "It slows down, stops at the Equator, and then turns the other way.",
        },
        {
          id: "twenty-four-everywhere",
          text: "It always takes 24 hours, but the sense reverses at the Equator.",
        },
      ],
      correctId: "stops-and-reverses",
      explanation:
        "Horizontal velocities couple only to the local vertical component Ω_z = Ω_⊕ sin λ of Earth's rotation. At 45° N, T = 24 / sin 45° ≈ 33.9 sidereal hours clockwise. On the Equator sin 0° = 0: the museum floor translates around Earth's axis without twisting about its own vertical normal, so the swing plane never turns. At 45° S, sin(−45°) < 0 reverses the turn to anticlockwise.",
    },
  ],

  notes: [
    {
      heading: "Eastward Drift of a Falling Body",
      paragraphs: [
        "In local East–North–Up axes (x, y, z) at latitude λ, Earth's angular velocity is Ω_⊕ = Ω_⊕(0, cos λ, sin λ). Substituting zeroth-order free fall v_R ≈ (0, 0, −gt) into −2Ω_⊕ × v_R gives a purely eastward acceleration ẍ = 2Ω_⊕ g t cos λ.",
        "Integrating twice from rest yields x(t) = ⅓ Ω_⊕ g t³ cos λ. Seen from space, the tower top starts with excess eastward speed Ω_⊕ h cos λ (which alone would give ½ Ω_⊕ g t³ cos λ), while radial central gravity trims the factor from ½ to ⅓.",
      ],
      equationLatex:
        "x(t) = \\tfrac{1}{3}\\Omega_\\oplus g t^3\\cos\\lambda \\implies \\Delta x = \\tfrac{1}{3}\\Omega_\\oplus\\cos\\lambda\\sqrt{\\frac{8h^3}{g}}",
    },
    {
      heading: "Foucault's Pendulum and the Sine of Latitude",
      paragraphs: [
        "For small horizontal swings (ż ≈ 0) of natural frequency ω_0 = √(g/h), the horizontal Coriolis terms couple x and y through Ω_z = Ω_⊕ sin λ. Writing ζ = x + i y gives ζ̈ + 2i Ω_z ζ̇ + ω_0² ζ = 0, solved by ζ(t) = e^{−i Ω_z t} η(t): a fixed inertial oscillation viewed from a floor turning at +Ω_⊕ sin λ.",
      ],
      equationLatex:
        "\\ddot{x} - 2\\Omega_z\\dot{y} + \\omega_0^2 x = 0, \\quad \\ddot{y} + 2\\Omega_z\\dot{x} + \\omega_0^2 y = 0 \\implies T_{\\text{Foucault}} = \\frac{24\\,\\text{sidereal h}}{|\\sin\\lambda|}",
    },
  ],
});
