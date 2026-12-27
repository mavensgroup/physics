import { defineLab, type Scene2DItem, type SketchLayer, type ViewDescriptor } from "../../src/studio/types";

type MMParams = {
  armL: number;
  armL2: number;
  shrink: string;
  lambdaNm: number;
  windKmS: number;
  angleDeg: number;
  autoTurn: string;
};

interface MMState {
  t: number;
  liveAngleDeg: number;
}

const C_LIGHT = 2.99792458e8; // m/s

/** Length of an arm that is `restL` long at rest, if motion through the ether shortens it along the wind only. */
function shrunkLength(restL: number, beta: number, thetaRad: number): number {
  const s = Math.sin(thetaRad);
  return restL * Math.sqrt((1 - beta * beta) / (1 - beta * beta * s * s));
}

/** Out and back along an arm at angle θ to the ether wind, by Galilean addition of velocities. */
function roundTrip(armL: number, beta: number, thetaRad: number): number {
  const s = Math.sin(thetaRad);
  return ((2 * armL) / C_LIGHT) * (Math.sqrt(1 - beta * beta * s * s) / (1 - beta * beta));
}

/** Path difference of the two arms, counted in wavelengths: what sets the position of the fringes. */
function fringeCount(q: MMParams, beta: number, thetaRad: number, shrink: boolean): number {
  const across = thetaRad + Math.PI / 2;
  const l1 = shrink ? shrunkLength(q.armL, beta, thetaRad) : q.armL;
  const l2 = shrink ? shrunkLength(q.armL2, beta, across) : q.armL2;
  return (C_LIGHT * (roundTrip(l1, beta, thetaRad) - roundTrip(l2, beta, across))) / (q.lambdaNm * 1e-9);
}

/** What nature does, seen from the ether: moving arms shrink, and the moving lamp also ticks slower by √(1 − β²). */
const observedCount = (q: MMParams, beta: number, thetaRad: number) =>
  fringeCount(q, beta, thetaRad, true) * Math.sqrt(1 - beta * beta);

const predictedCount = (q: MMParams, beta: number, thetaRad: number) => fringeCount(q, beta, thetaRad, q.shrink === "on");

type Count = typeof predictedCount;

/** Shift when the table turns from 0 to θ in a steady wind. */
const turnShift = (count: Count, q: MMParams, beta: number, thetaRad: number) =>
  count(q, beta, 0) - count(q, beta, thetaRad);

/** Shift when the wind rises from zero to β and the table stays still. */
const windShift = (count: Count, q: MMParams, beta: number, thetaRad: number) =>
  count(q, beta, thetaRad) - count(q, 0, thetaRad);

const betaOf = (windKmS: number) => (windKmS * 1e3) / C_LIGHT;

/** Three decimals, without a minus sign in front of zero. */
const shown = (x: number) => (Math.abs(x) < 5e-4 ? 0 : x).toFixed(3);

function buildSketch(): ReadonlyArray<SketchLayer> {
  const wave: Array<readonly [number, number]> = [];
  for (let i = 0; i <= 60; i++) {
    const u = (i / 60) * Math.PI;
    wave.push([(i / 60) * 1.4 - 0.7, 0.45 * (1 - Math.cos(2 * u)) - 0.35]);
  }
  return [
    {
      role: "primary",
      points: [
        [-0.85, 0],
        [0.85, 0],
      ],
    },
    {
      role: "secondary",
      points: [
        [0, -0.75],
        [0, 0.85],
      ],
    },
    { role: "accent", points: wave },
  ];
}

export default defineLab<MMParams, MMState>({
  id: "michelson-morley-interferometer",
  kind: "demo",
  unit: "Chapter 5.4 · The Michelson–Morley Experiment",
  title: "Michelson–Morley: The Fringe Shift That Never Came",
  subtitle:
    "Turn an interferometer in an ether wind, then try to save the ether by letting the arms shrink, and compare each prediction with what is observed.",
  tags: ["Michelson–Morley", "Ether Wind", "Interferometer", "Speed of Light"],
  sketch: buildSketch,
  lenses: [
    { id: "shift", label: "Fringe Shift · ΔN(θ)" },
    { id: "waves", label: "Detector Waves" },
    { id: "wind", label: "Changing Wind · ΔN(v)" },
  ],
  steps: [
    {
      id: "mm-1887-zero",
      title: "1. The 1887 Setup Aligned With the Wind (θ = 0°)",
      prose:
        "Load Michelson and Morley's 1887 numbers (Example 5.2): effective arm length L = 11 m, wavelength λ = 500 nm, and Earth's orbital speed v = 30 km/s as the presumed ether wind along +x. At θ = 0°, arm 1 lies along the wind (t_∥ ≈ (2L/c)(1 + v²/c²)) and arm 2 lies across it (t_⊥ ≈ (2L/c)(1 + ½v²/c²)). Alone, a static delay could be mistaken for a micron of arm-length inequality.",
      equationLatex:
        "\\Delta t(0^\\circ) = t_\\parallel - t_\\perp \\approx \\frac{Lv^2}{c^3}",
      patch: { armL: 11, armL2: 11, shrink: "off", lambdaNm: 500, windKmS: 30, angleDeg: 0, autoTurn: "off" },
    },
    {
      id: "mm-ninety-turn",
      title: "2. Turn the Stone Table Through 90°",
      prose:
        "Rotate the apparatus to θ = 90°, swapping the parallel and perpendicular arms. The ether theory predicts that the delay reverses sign, shifting the interference fringes by ΔN = 2Lv²/(λc²) = 0.441 fringes — forty-four times larger than the 0.01-fringe resolution limit (dashed horizontal rule). Switch to the Detector Waves lens to see the ether wave shift almost half a cycle out of phase.",
      equationLatex:
        "\\Delta N(90^\\circ) = \\frac{2Lv^2}{\\lambda c^2} = \\frac{2(11)(3.0\\times 10^4)^2}{(5.0\\times 10^{-7})(3.0\\times 10^8)^2} \\approx 0.44",
      patch: { armL: 11, armL2: 11, shrink: "off", lambdaNm: 500, windKmS: 30, angleDeg: 90, autoTurn: "off" },
    },
    {
      id: "mm-continuous-rotation",
      title: "3. Continuous Rotation Floating on Mercury",
      prose:
        "Here continuous turning is active. In an ether wind, the fringes heave back and forth twice per revolution as (Lv²/λc²)(1 − cos 2θ). Across every orientation and season, experiment sees the flat zero line: the round-trip speed of light is c in both arms at every angle.",
      equationLatex:
        "\\Delta N_{\\text{ether}}(\\theta) = \\frac{Lv^2}{\\lambda c^2}(1 - \\cos 2\\theta), \\qquad \\Delta N_{\\text{observed}}(\\theta) = 0",
      patch: { armL: 11, armL2: 11, shrink: "off", lambdaNm: 500, windKmS: 30, angleDeg: 45, autoTurn: "on" },
    },
    {
      id: "mm-shrinking-arms",
      title: "4. Can Shrinking Arms Save the Ether?",
      prose:
        "FitzGerald and Lorentz suggested that an arm moving through the ether shrinks along its motion by √(1 − v²/c²). For 11 m at 30 km/s that is only 55 nm, but it is exactly enough: both round trips now take the same time at every angle, and the dashed prediction falls onto zero. Turning the table can no longer reveal the wind, whatever its speed.",
      equationLatex:
        "L_\\parallel = L\\sqrt{1 - \\frac{v^2}{c^2}} \\quad\\Longrightarrow\\quad t_\\parallel = t_\\perp = \\frac{2L/c}{\\sqrt{1 - v^2/c^2}}",
      lens: "shift",
      patch: { armL: 11, armL2: 11, shrink: "on", lambdaNm: 500, windKmS: 30, angleDeg: 45, autoTurn: "on" },
    },
    {
      id: "mm-unequal-arms",
      title: "5. Unequal Arms: Shrinking Is Not Enough",
      prose:
        "Now shorten arm 2 to 4 m and leave the table still. Both round trips grow by the same factor 1/√(1 − v²/c²), so the longer arm falls behind by more. If the wind changes, the fringes must drift: by 0.56 between v = 0 and 60 km/s. In 1932 Kennedy and Thorndike watched unequal arms for months, while the Earth's velocity changed, and saw no drift. (Their arms differed by much less than 7 m.) Shrinking alone fails: moving clocks must run slow as well.",
      equationLatex:
        "\\Delta N(v) = \\frac{2(L_1 - L_2)}{\\lambda}\\left(\\frac{1}{\\sqrt{1 - v^2/c^2}} - 1\\right) \\approx \\frac{(L_1 - L_2)v^2}{\\lambda c^2}",
      lens: "wind",
      patch: { armL: 11, armL2: 4, shrink: "on", lambdaNm: 500, windKmS: 60, angleDeg: 0, autoTurn: "off" },
    },
  ],
  defaultParams: {
    armL: 11,
    armL2: 11,
    shrink: "off",
    lambdaNm: 500,
    windKmS: 30,
    angleDeg: 90,
    autoTurn: "on",
  },
  controls: [
    {
      kind: "segmented",
      key: "autoTurn",
      label: "Table Rotation",
      options: [
        { value: "on", label: "Continuous turn" },
        { value: "off", label: "Manual angle θ" },
      ],
      resetsSimulation: false,
    },
    {
      kind: "slider",
      key: "angleDeg",
      label: "Apparatus angle θ",
      unit: "°",
      min: 0,
      max: 180,
      step: 5,
      digits: 0,
      resetsSimulation: false,
    },
    {
      kind: "segmented",
      key: "shrink",
      label: "Arms Moving Through the Ether",
      options: [
        { value: "off", label: "Keep their length" },
        { value: "on", label: "Shrink along the wind" },
      ],
      resetsSimulation: false,
    },
    {
      kind: "slider",
      key: "armL",
      label: "Arm 1 length L_1",
      unit: "m",
      min: 2,
      max: 20,
      step: 1,
      digits: 0,
      resetsSimulation: false,
    },
    {
      kind: "slider",
      key: "armL2",
      label: "Arm 2 length L_2",
      unit: "m",
      min: 2,
      max: 20,
      step: 1,
      digits: 0,
      resetsSimulation: false,
    },
    {
      kind: "slider",
      key: "lambdaNm",
      label: "Wavelength λ",
      unit: "nm",
      min: 400,
      max: 700,
      step: 50,
      digits: 0,
      resetsSimulation: false,
    },
    {
      kind: "slider",
      key: "windKmS",
      label: "Ether wind speed v",
      unit: "km/s",
      min: 0,
      max: 60,
      step: 5,
      digits: 0,
      resetsSimulation: false,
    },
  ],
  dt: 0.016,
  stepsPerFrame: 1,

  init(q) {
    return { t: 0, liveAngleDeg: q.angleDeg };
  },

  step(s, q, dt) {
    if (q.autoTurn !== "on") {
      return { t: s.t + dt, liveAngleDeg: q.angleDeg };
    }
    let nextDeg = s.liveAngleDeg + 28 * dt;
    if (nextDeg > 180) nextDeg -= 180;
    return { t: s.t + dt, liveAngleDeg: nextDeg };
  },

  views(s, q, lens) {
    const thetaDeg = q.autoTurn === "on" ? s.liveAngleDeg : q.angleDeg;
    const th = (thetaDeg * Math.PI) / 180;
    const u1: readonly [number, number] = [Math.cos(th), Math.sin(th)];
    const u2: readonly [number, number] = [-Math.sin(th), Math.cos(th)];

    const r1 = 0.3 + (q.armL / 20) * 0.82;
    const r2 = 0.3 + (q.armL2 / 20) * 0.82;
    const m1: readonly [number, number] = [r1 * u1[0], r1 * u1[1]];
    const m2: readonly [number, number] = [r2 * u2[0], r2 * u2[1]];
    const src: readonly [number, number] = [-0.85 * u1[0], -0.85 * u1[1]];
    const det: readonly [number, number] = [-0.85 * u2[0], -0.85 * u2[1]];

    const tableRing: Array<readonly [number, number]> = [];
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      tableRing.push([1.22 * Math.cos(a), 1.22 * Math.sin(a)]);
    }

    const phase = (s.t * 0.85) % 1;
    const bounce = phase < 0.5 ? 2 * phase : 2 * (1 - phase);
    const pulse1: readonly [number, number] = [bounce * m1[0], bounce * m1[1]];
    const pulse2: readonly [number, number] = [bounce * m2[0], bounce * m2[1]];

    const windItems: Scene2DItem[] = [];
    if (q.windKmS > 0) {
      const wLen = 0.22 + (q.windKmS / 60) * 0.42;
      for (const yRow of [-1.36, 1.36]) {
        windItems.push({
          type: "vector",
          from: [-0.45, yRow],
          to: [-0.45 + wLen, yRow],
          tone: "reference",
          style: "dashed",
          label: yRow > 0 ? "ether wind v" : undefined,
        });
      }
    }

    const splitterA: readonly [number, number] = [0.16 * (u1[0] + u2[0]), 0.16 * (u1[1] + u2[1])];
    const splitterB: readonly [number, number] = [-splitterA[0], -splitterA[1]];

    const items: Scene2DItem[] = [
      ...windItems,
      { type: "curve", points: tableRing, tone: "muted", style: "dashed", emphasis: "faint" },
      { type: "curve", points: [src, [0, 0]], tone: "muted" },
      { type: "curve", points: [[0, 0], det], tone: "muted" },
      { type: "curve", points: [[0, 0], m1], tone: "primary", emphasis: "strong", label: "Arm 1" },
      { type: "curve", points: [[0, 0], m2], tone: "secondary", emphasis: "strong", label: "Arm 2" },
      { type: "curve", points: [splitterB, splitterA], tone: "neutral", emphasis: "strong" },
      {
        type: "curve",
        points: [
          [m1[0] - 0.14 * u2[0], m1[1] - 0.14 * u2[1]],
          [m1[0] + 0.14 * u2[0], m1[1] + 0.14 * u2[1]],
        ],
        tone: "neutral",
        emphasis: "strong",
      },
      {
        type: "curve",
        points: [
          [m2[0] - 0.14 * u1[0], m2[1] - 0.14 * u1[1]],
          [m2[0] + 0.14 * u1[0], m2[1] + 0.14 * u1[1]],
        ],
        tone: "neutral",
        emphasis: "strong",
      },
      { type: "body", at: src, tone: "muted", size: "sm", label: "source" },
      { type: "body", at: det, tone: "potential", size: "sm", label: "detector" },
      { type: "body", at: pulse1, tone: "primary", size: "sm" },
      { type: "body", at: pulse2, tone: "secondary", size: "sm" },
    ];

    const tableView: ViewDescriptor = {
      kind: "scene2d",
      id: "mm-table",
      title: "Michelson Interferometer Turning in Presumed Ether Wind",
      caption: "Schematic arm scale and slowed light pulses · Arm 1 makes angle θ with the wind · Any shrinking is far too small to draw",
      domain: { x: [-1.55, 1.55], y: [-1.55, 1.55] },
      axisLabels: { x: "x (schematic)", y: "y (schematic)" },
      items,
    };

    const beta = betaOf(q.windKmS);
    const liveEther = turnShift(predictedCount, q, beta, th);
    const liveObserved = turnShift(observedCount, q, beta, th);

    if (lens === "waves") {
      // Travelling interference fringes at the detector: each wave is shifted by 2π times its own ΔN(θ).
      const obsFringes: Array<readonly [number, number]> = [];
      const etherFringes: Array<readonly [number, number]> = [];
      const dPhi = 2 * Math.PI * liveEther;
      const carrier = 2.5 * s.t;
      for (let i = 0; i <= 120; i++) {
        const x = (i / 120) * 3;
        const kx = 2 * Math.PI * x - carrier;
        obsFringes.push([x, 0.5 * (Math.cos(kx) + Math.cos(kx - 2 * Math.PI * liveObserved))]);
        etherFringes.push([x, 0.5 * (Math.cos(kx) + Math.cos(kx - dPhi))]);
      }
      return [
        tableView,
        {
          kind: "plot2d",
          id: "mm-detector-waves",
          title: "Recombined Waves at the Detector After the Turn",
          caption: "At ΔN = 0.50 fringes the ether sum collapses by destructive interference; observed fringes stay locked",
          domain: { x: [0, 3], y: [-1.25, 1.25] },
          axisLabels: { x: "Fringe coordinate (cycles)", y: "Recombined amplitude" },
          series: [
            { label: "Ether sum ½(E_1 + E_2)", points: etherFringes, tone: "force", style: "dashed" },
            { label: "Observed sum", points: obsFringes, tone: "primary" },
          ],
        },
      ];
    }

    if (lens === "wind") {
      const predicted: Array<readonly [number, number]> = [];
      const observed: Array<readonly [number, number]> = [];
      for (let v = 0; v <= 60; v++) {
        predicted.push([v, windShift(predictedCount, q, betaOf(v), th)]);
        observed.push([v, windShift(observedCount, q, betaOf(v), th)]);
      }
      const end = predicted[predicted.length - 1]![1];
      return [
        tableView,
        {
          kind: "plot2d",
          id: "mm-wind-plot",
          title: "Drift of the Fringes as the Wind Changes, Table Still",
          caption: "Shift from the fringe position at v = 0 · With shrinking arms the prediction depends only on L_1 − L_2",
          domain: { x: [0, 60], y: [Math.min(-0.1, end * 1.15), Math.max(0.7, end * 1.15)] },
          axisLabels: { x: "Ether wind v (km/s)", y: "Drift ΔN" },
          series: [
            { label: "Ether", points: predicted, tone: "force", style: "dashed" },
            { label: "Observed", points: observed, tone: "primary" },
          ],
          markers: [
            { at: [q.windKmS, windShift(predictedCount, q, beta, th)], tone: "force" },
            { at: [q.windKmS, windShift(observedCount, q, beta, th)], tone: "primary" },
          ],
        },
      ];
    }

    const etherCurve: Array<readonly [number, number]> = [];
    const obsCurve: Array<readonly [number, number]> = [];
    for (let deg = 0; deg <= 180; deg += 2) {
      const r = (deg * Math.PI) / 180;
      etherCurve.push([deg, turnShift(predictedCount, q, beta, r)]);
      obsCurve.push([deg, turnShift(observedCount, q, beta, r)]);
    }
    const yTop = Math.max(0.6, turnShift(predictedCount, q, beta, Math.PI / 2) * 1.18);

    return [
      tableView,
      {
        kind: "plot2d",
        id: "mm-fringe-plot",
        title: "Fringe Shift ΔN(θ): Ether Prediction vs. Observed",
        caption: "Dashed horizontal line at 0.01 fringes marks Michelson and Morley's 1887 detection threshold",
        domain: { x: [0, 180], y: [-0.08, yTop] },
        axisLabels: { x: "Rotation angle θ (°)", y: "Fringe shift ΔN" },
        series: [
          { label: "Ether", points: etherCurve, tone: "force", style: "dashed" },
          { label: "Observed", points: obsCurve, tone: "primary" },
        ],
        horizontalRules: [{ y: 0.01, tone: "reference", style: "dashed", label: "1887 limit" }],
        markers: [
          { at: [thetaDeg, liveEther], tone: "force" },
          { at: [thetaDeg, liveObserved], tone: "primary" },
        ],
      },
    ];
  },

  meters(s, q) {
    const thetaDeg = q.autoTurn === "on" ? s.liveAngleDeg : q.angleDeg;
    const th = (thetaDeg * Math.PI) / 180;
    const beta = betaOf(q.windKmS);
    const turned = turnShift(predictedCount, q, beta, th);
    const drift = windShift(predictedCount, q, beta, th);
    const seen = Math.max(
      Math.abs(turnShift(observedCount, q, beta, th)),
      Math.abs(windShift(observedCount, q, beta, th)),
    );
    return [
      { id: "angle", label: "Angle θ", value: thetaDeg.toFixed(0), unit: "°" },
      { id: "ether-now", label: "Ether: turned to θ", value: shown(turned), unit: "fringes", tone: turned > 0.01 ? "warn" : "neutral" },
      { id: "ether-90", label: "Ether: full 90° turn", value: shown(turnShift(predictedCount, q, beta, Math.PI / 2)), unit: "fringes" },
      { id: "ether-wind", label: "Ether: wind from 0 to v", value: shown(drift), unit: "fringes", tone: Math.abs(drift) > 0.01 ? "warn" : "neutral" },
      { id: "obs-now", label: "Observed, either way", value: shown(seen), unit: "fringes", tone: "ok" },
    ];
  },

  challenges: [
    {
      id: "mm-why-rotate-ninety",
      kicker: "Concept Check · Why Rotate the Interferometer?",
      question:
        "In the ether theory, why did Michelson and Morley have to rotate their interferometer through 90° (doubling the shift to ΔN = 2Lv²/(λc²)) rather than simply reading the delay Lv²/c³ at one fixed orientation?",
      mathLatex:
        "t_\\parallel - t_\\perp \\approx \\frac{Lv^2}{c^3} \\qquad\\Longrightarrow\\qquad \\Delta N(90^\\circ) = \\frac{2Lv^2}{\\lambda c^2}",
      setupPatch: { armL: 11, armL2: 11, shrink: "off", lambdaNm: 500, windKmS: 30, angleDeg: 90, autoTurn: "off" },
      choices: [
        {
          id: "zero-at-zero",
          text: "Because at θ = 0° the two travel times t_∥ and t_⊥ are equal; a difference appears only at 90°.",
        },
        {
          id: "arm-inequality",
          text: "Because the two 11 m arms could never be ground to equal length within a fraction of a 500 nm wavelength; rotating 90° swaps their roles relative to the wind and doubles the change.",
        },
        {
          id: "first-order-v",
          text: "Because rotating by 90° converts a second-order v²/c² effect into a much larger first-order v/c effect.",
        },
      ],
      correctId: "arm-inequality",
      explanation:
        "One fringe corresponds to an arm-length difference of ½λ = 250 nm across 11 m — impossible to guarantee mechanically. Holding the arms rigid while rotating the whole stone slab by 90° keeps any mechanical length difference constant while flipping the sign of t_∥ − t_⊥, producing a clean modulation ΔN = 2Lv²/(λc²).",
    },
  ],

  notes: [
    {
      heading: "Parallel vs. Perpendicular Round Trips in an Ether Wind",
      paragraphs: [
        "Under Galilean velocity addition in an ether wind v, light travelling parallel to the wind takes t_∥ = L/(c + v) + L/(c − v) = (2L/c)/(1 − v²/c²), whereas light crossing perpendicular to the wind aims slightly upstream at net speed √(c² − v²), taking t_⊥ = (2L/c)/√(1 − v²/c²).",
        "Both round trips are slowed by the wind, but the parallel arm is slowed twice as much at O(v²/c²), giving t_∥ − t_⊥ ≈ Lv²/c³.",
      ],
      equationLatex:
        "t_\\parallel = \\frac{2L/c}{1 - v^2/c^2}, \\qquad t_\\perp = \\frac{2L/c}{\\sqrt{1 - v^2/c^2}}, \\qquad \\Delta N(90^\\circ) = \\frac{2Lv^2}{\\lambda c^2}",
    },
    {
      heading: "How the Shift Grows",
      paragraphs: [
        "With arms that keep their length, turning by 90° shifts the fringes by (L_1 + L_2)v²/(λc²), which is 2Lv²/(λc²) for equal arms. Doubling the wind makes the shift four times larger; doubling both arms only doubles it.",
      ],
      equationLatex: "\\Delta N(90^\\circ) = \\frac{(L_1 + L_2)\\,v^2}{\\lambda c^2}",
    },
    {
      heading: "From a Patch to a Theory",
      paragraphs: [
        "If arms shrink along their motion, both round trips are longer by the same factor 1/√(1 − v²/c²), whatever the direction of the arm. A turning table then shows nothing, even with unequal arms. But the delay between unequal arms still depends on v, so a change in the Earth's velocity would show.",
        "The last trace goes only if a moving lamp also ticks slower by √(1 − v²/c²). Then the number of wavelengths in the delay no longer depends on v at all. Einstein's two postulates give both effects together, for every length and every clock, and no wind is left to look for.",
      ],
      equationLatex:
        "N = \\nu_0\\sqrt{1 - \\frac{v^2}{c^2}}\\;\\cdot\\;\\frac{2(L_1 - L_2)/c}{\\sqrt{1 - v^2/c^2}} = \\frac{2(L_1 - L_2)}{\\lambda}",
    },
  ],
});
