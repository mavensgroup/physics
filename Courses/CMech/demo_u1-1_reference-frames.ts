import {
  defineLab,
  type Scene2DItem,
  type SemanticTone,
  type SketchLayer,
} from "../../src/studio/types";

type FrameParams = {
  observer: string;
  showHalley: string;
  speed: number;
  zoomRange: number;
};

interface CelestialBody {
  id: string;
  label: string;
  a: number;
  e: number;
  period: number;
  tilt: number;
  size: "sm" | "md" | "lg";
  tone: SemanticTone;
}

// Jupiter (really 5.2 AU) and the comet (Halley: 17.8 AU, e = 0.967) are on smaller orbits so that
// everything fits one figure. Their periods still obey Kepler's third law, P² = a³.
const BODIES: ReadonlyArray<CelestialBody> = [
  { id: "sun", label: "Sun", a: 0, e: 0, period: 1, tilt: 0, size: "lg", tone: "secondary" },
  { id: "mercury", label: "Mercury", a: 0.39, e: 0, period: 0.241, tilt: 0, size: "sm", tone: "muted" },
  { id: "venus", label: "Venus", a: 0.72, e: 0, period: 0.615, tilt: 0, size: "md", tone: "potential" },
  { id: "earth", label: "Earth", a: 1.0, e: 0, period: 1.0, tilt: 0, size: "md", tone: "primary" },
  { id: "mars", label: "Mars", a: 1.52, e: 0, period: 1.881, tilt: 0, size: "md", tone: "force" },
  { id: "jupiter", label: "Jupiter", a: 2.45, e: 0, period: 3.835, tilt: 0, size: "lg", tone: "secondary" },
  {
    id: "halley",
    label: "Comet",
    a: 1.45,
    e: 0.86,
    period: 1.74,
    tilt: Math.PI / 6,
    size: "sm",
    tone: "reference",
  },
];

interface PlanetaryState {
  t: number;
  helioTrails: Record<string, Array<readonly [number, number]>>;
  obsTrails: Record<string, Array<readonly [number, number]>>;
}

function solveKeplerAnomaly(meanAnomaly: number, e: number): number {
  let E = meanAnomaly;
  for (let i = 0; i < 7; i++) {
    E = E - (E - e * Math.sin(E) - meanAnomaly) / (1 - e * Math.cos(E));
  }
  return E;
}

function heliocentricPos(body: CelestialBody, t: number): [number, number] {
  if (body.a === 0) return [0, 0];
  if (body.e === 0) {
    const ang = (2 * Math.PI * t) / body.period;
    return [body.a * Math.cos(ang), body.a * Math.sin(ang)];
  }
  const m = (((2 * Math.PI * t) / body.period) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
  const E = solveKeplerAnomaly(m, body.e);
  const xOrb = body.a * (Math.cos(E) - body.e);
  const yOrb = body.a * Math.sqrt(1 - body.e * body.e) * Math.sin(E);
  const c = Math.cos(body.tilt);
  const s = Math.sin(body.tilt);
  return [xOrb * c - yOrb * s, xOrb * s + yOrb * c];
}

function buildHeroSketch(): ReadonlyArray<SketchLayer> {
  const marsEpicycle: Array<readonly [number, number]> = [];
  const earthCircle: Array<readonly [number, number]> = [];
  const earth = BODIES[3]!;
  const mars = BODIES[4]!;

  for (let i = 0; i <= 320; i++) {
    const t = (i / 320) * 3.8;
    const [ex, ey] = heliocentricPos(earth, t);
    const [mx, my] = heliocentricPos(mars, t);
    marsEpicycle.push([mx - ex, my - ey]);
    if (t <= 1.02) earthCircle.push([ex, ey]);
  }
  return [
    { role: "primary", points: marsEpicycle },
    { role: "secondary", points: earthCircle },
  ];
}

function activeBodies(params: FrameParams): ReadonlyArray<CelestialBody> {
  return BODIES.filter((b) => b.id !== "halley" || params.showHalley === "on" || params.observer === "halley");
}

export default defineLab<FrameParams, PlanetaryState>({
  id: "planetary-reference-frames",
  kind: "demo",
  unit: "Chapter 1.2 · Reference Frames & Coordinate Choice",
  title: "Planetary Motion & Epicycles Across Reference Frames",
  subtitle:
    "Side-by-side comparison of the same solar system viewed from the Sun's inertial frame versus co-moving geocentric, planetary, and cometary frames.",
  tags: ["Guided Demo", "Heliocentric vs Geocentric", "Retrograde Epicycles"],
  sketch: buildHeroSketch,

  steps: [
    {
      id: "helio",
      title: "Heliocentric Inertial Frame",
      prose:
        "Place the origin on the Sun. Every planet sweeps a simple, closed conic section under a single 1/r² central force: space looks homogeneous and isotropic, and angular momentum about the origin is conserved.",
      equationLatex: "\\mathbf{r}'_i(t) = \\mathbf{r}_i(t) - \\mathbf{r}_{\\odot} = \\mathbf{r}_i(t)",
      patch: { observer: "sun", showHalley: "on", zoomRange: 3.2, speed: 1.0 },
    },
    {
      id: "geo-epicycles",
      title: "Geocentric Retrograde Loops",
      prose:
        "Now stand on Earth (right panel) while watching the exact same motion on the left. Every time faster inner Earth overtakes Mars, Mars appears to halt, back up in a tight retrograde loop, and resume—why ancient astronomy needed epicycles!",
      equationLatex: "\\mathbf{r}'_{\\text{Mars}}(t) = \\mathbf{r}_{\\text{Mars}}(t) - \\mathbf{r}_{\\oplus}(t)",
      patch: { observer: "earth", showHalley: "off", zoomRange: 3.6, speed: 1.25 },
    },
    {
      id: "mars-frame",
      title: "Standing on Mars",
      prose:
        "Shift the origin to Mars. Now the Sun orbits Mars once every 1.88 Earth years, carrying Mercury, Venus, and Earth along as an inner cluster of tight flower-petal loops.",
      equationLatex: "\\mathbf{r}'_i(t) = \\mathbf{r}_i(t) - \\mathbf{r}_{\\text{Mars}}(t)",
      patch: { observer: "mars", showHalley: "off", zoomRange: 4.2, speed: 1.25 },
    },
    {
      id: "halley-frame",
      title: "Riding a Halley-like Comet (e = 0.86)",
      prose:
        "Bolt your coordinate axes onto an eccentric comet whipping rapidly past perihelion and lingering at aphelion. Nothing physically changed in the solar system—yet because this frame accelerates violently, every planet traces a wild spirograph. Frame choice decides whether F = ma is simple or hideous.",
      equationLatex: "m\\ddot{\\mathbf{r}}'_i = \\mathbf{F}_i - m\\ddot{\\mathbf{r}}_{\\text{comet}}(t)",
      patch: { observer: "halley", showHalley: "on", zoomRange: 5.2, speed: 1.0 },
    },
  ],

  defaultParams: {
    observer: "earth",
    showHalley: "on",
    speed: 1.0,
    zoomRange: 3.4,
  },

  controls: [
    {
      kind: "segmented",
      key: "observer",
      label: "Observer Rest Frame (Right Panel Origin)",
      options: [
        { value: "sun", label: "Sun" },
        { value: "earth", label: "Earth" },
        { value: "mars", label: "Mars" },
        { value: "jupiter", label: "Jupiter" },
        { value: "halley", label: "Comet" },
      ],
      resetsSimulation: true,
    },
    {
      kind: "segmented",
      key: "showHalley",
      label: "Eccentric Comet (e = 0.86)",
      options: [
        { value: "on", label: "Visible" },
        { value: "off", label: "Hidden" },
      ],
      resetsSimulation: true,
    },
    {
      kind: "slider",
      key: "speed",
      label: "Time Speed",
      unit: "×",
      min: 0.25,
      max: 2.5,
      step: 0.25,
      digits: 2,
      resetsSimulation: false,
    },
    {
      kind: "slider",
      key: "zoomRange",
      label: "Domain Span",
      unit: "AU",
      min: 2.2,
      max: 5.5,
      step: 0.2,
      digits: 1,
      resetsSimulation: false,
    },
  ],

  dt: 0.004,
  stepsPerFrame: 2,

  init(params) {
    const helioTrails: Record<string, Array<readonly [number, number]>> = {};
    const obsTrails: Record<string, Array<readonly [number, number]>> = {};
    const obsBody = BODIES.find((b) => b.id === params.observer) ?? BODIES[0]!;
    const [ox, oy] = heliocentricPos(obsBody, 0);

    for (const b of BODIES) {
      const [hx, hy] = heliocentricPos(b, 0);
      helioTrails[b.id] = [[hx, hy]];
      obsTrails[b.id] = [[hx - ox, hy - oy]];
    }
    return { t: 0, helioTrails, obsTrails };
  },

  step(state, params, baseDt) {
    const tNext = state.t + baseDt * params.speed;
    const obsBody = BODIES.find((b) => b.id === params.observer) ?? BODIES[0]!;
    const [ox, oy] = heliocentricPos(obsBody, tNext);

    const helioTrails: Record<string, Array<readonly [number, number]>> = {};
    const obsTrails: Record<string, Array<readonly [number, number]>> = {};
    const maxPts = 950;

    for (const b of BODIES) {
      const [hx, hy] = heliocentricPos(b, tNext);
      const prevH = state.helioTrails[b.id] ?? [];
      const prevO = state.obsTrails[b.id] ?? [];
      helioTrails[b.id] =
        prevH.length > maxPts ? [...prevH.slice(prevH.length - maxPts), [hx, hy]] : [...prevH, [hx, hy]];
      obsTrails[b.id] =
        prevO.length > maxPts
          ? [...prevO.slice(prevO.length - maxPts), [hx - ox, hy - oy]]
          : [...prevO, [hx - ox, hy - oy]];
    }

    return { t: tNext, helioTrails, obsTrails };
  },

  views(state, params) {
    const span = params.zoomRange;
    const visible = activeBodies(params);

    const helioItems: Scene2DItem[] = [];
    const obsItems: Scene2DItem[] = [];

    for (const b of visible) {
      const hTrail = state.helioTrails[b.id] ?? [];
      helioItems.push({
        type: "curve",
        points: hTrail,
        tone: b.tone,
        emphasis: b.id === params.observer ? "normal" : "faint",
      });
      const hCurr = hTrail[hTrail.length - 1];
      if (hCurr) {
        helioItems.push({
          type: "body",
          at: hCurr,
          tone: b.tone,
          size: b.size,
          label: b.id === params.observer ? `${b.label} (Observer)` : b.label,
        });
      }

      const oTrail = state.obsTrails[b.id] ?? [];
      if (b.id !== params.observer) {
        obsItems.push({
          type: "curve",
          points: oTrail,
          tone: b.tone,
          emphasis: b.id === "mars" || b.id === "halley" ? "normal" : "faint",
        });
      }
      const oCurr = oTrail[oTrail.length - 1];
      if (oCurr) {
        obsItems.push({
          type: "body",
          at: oCurr,
          tone: b.tone,
          size: b.size,
          label: b.label,
        });
      }
    }

    return [
      {
        kind: "scene2d",
        id: "heliocentric",
        title: "Inertial Heliocentric Frame (Sun Fixed)",
        caption: "Kepler orbits with the Sun at a focus. Jupiter and the comet are drawn on smaller orbits than the real ones",
        domain: { x: [-span, span], y: [-span, span] },
        axisLabels: { x: "x (AU)", y: "y (AU)" },
        items: helioItems,
      },
      {
        kind: "scene2d",
        id: "observer-frame",
        title: "Observer's Co-Moving Rest Frame (r' = r − r_obs)",
        caption: "Apparent epicycles & rosettes from pure frame subtraction",
        domain: { x: [-span, span], y: [-span, span] },
        axisLabels: { x: "x' (AU)", y: "y' (AU)" },
        items: obsItems,
      },
    ];
  },

  meters(state, params) {
    const obs = BODIES.find((b) => b.id === params.observer) ?? BODIES[0]!;
    const marsTrail = state.obsTrails["mars"] ?? [[0, 0]];
    const marsPos = marsTrail[marsTrail.length - 1] ?? [0, 0];
    const marsDist = Math.hypot(marsPos[0], marsPos[1]);

    return [
      { id: "years", label: "Elapsed Time", value: state.t.toFixed(2), unit: "Earth yr" },
      { id: "frame", label: "Fixed Origin", value: obs.label },
      {
        id: "inertial",
        label: "Frame Character",
        value: obs.id === "sun" ? "Inertial" : "Non-Inertial",
        tone: obs.id === "sun" ? "ok" : "warn",
      },
      { id: "mars-sep", label: "Observer–Mars Dist.", value: marsDist.toFixed(2), unit: "AU" },
    ];
  },

  challenges: [
    {
      id: "retrograde-cause",
      kicker: "Concept Check · Geocentric Retrograde Loops",
      question:
        "In the Earth-centred (right) panel, Mars periodically loops backward even though both Earth and Mars orbit counter-clockwise in the Sun's frame without ever reversing velocity. When does the midpoint of Mars's backward loop occur?",
      setupPatch: { observer: "earth", showHalley: "off", zoomRange: 3.6, speed: 1.25 },
      choices: [
        {
          id: "opposition",
          text: "At opposition — when inner, faster Earth passes directly between the Sun and slower Mars (minimum Observer–Mars distance).",
        },
        {
          id: "conjunction",
          text: "At superior conjunction — when Mars passes behind the Sun at maximum distance from Earth.",
        },
        {
          id: "perihelion",
          text: "Only when Mars has large orbital eccentricity; perfectly circular orbits never show retrograde loops.",
        },
      ],
      correctId: "opposition",
      explanation:
        "Kepler's third law gives v ∝ a⁻¹/², so Earth (a = 1 AU) moves faster tangentially than Mars (a = 1.52 AU). Even for two perfectly circular orbits (e = 0 here!), whenever Earth overtakes Mars on the inside track at opposition, v_Mars - v_Earth points backward!",
    },
  ],

  notes: [
    {
      heading: "Why Newton's First Law Comes Before the Second",
      paragraphs: [
        "As Section 1.1–1.2 of the lecture notes emphasizes, Newton's first law is not the F = 0 special case of F = ma: it is the physical claim that an inertial frame exists in which free bodies move in straight lines and space is homogeneous and isotropic.",
        "Subtracting an accelerating origin r_obs(t) is kinematically valid in every panel above, yet in any planet- or comet-fixed frame an extra frame-acceleration force -m r̈_obs(t) contaminates every equation of motion.",
      ],
      equationLatex:
        "\\mathbf{r}'_i(t) = \\mathbf{r}_i(t) - \\mathbf{r}_{\\text{obs}}(t) \\implies m_i\\ddot{\\mathbf{r}}'_i = \\mathbf{F}_i - m_i\\ddot{\\mathbf{r}}_{\\text{obs}}(t)",
    },
  ],
});
