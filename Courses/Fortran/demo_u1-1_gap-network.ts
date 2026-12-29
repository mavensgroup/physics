import { defineLab, type Scene2DItem, type SketchLayer, type ViewDescriptor } from "../../src/studio/types";

type Params = { target: number; reach: string; sample: number };

/** Atoms along each side. Every second row is shifted by half a spacing, which makes a triangular grid. */
const L = 28;
const SITES = L * L;
const ROW = Math.sqrt(3) / 2;
const place = (site: number): readonly [number, number] => {
  const row = Math.floor(site / L);
  return [(site % L) + (row % 2) / 2, row * ROW];
};

interface Sheet {
  /** The order in which atoms are taken out. */
  order: ReadonlyArray<number>;
  neighbours: ReadonlyArray<ReadonlyArray<number>>;
  /** Size of the largest network after 0, 1, 2, ... atoms have been taken out. */
  largest: ReadonlyArray<number>;
  /** How many gaps it took to connect the left side with the right. */
  connectedAt: number;
}

interface State {
  gaps: number;
  sheet: Sheet;
}

/** Repeatable random numbers from 0 to 1 (mulberry32). */
function random(seed: number): () => number {
  let a = seed * 7919;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function neighboursWithin(reach: number): number[][] {
  const near = Math.ceil(reach / ROW);
  return Array.from({ length: SITES }, (_, site) => {
    const [x, y] = place(site);
    const row = Math.floor(site / L);
    const found: number[] = [];
    for (let r = Math.max(0, row - near); r <= Math.min(L - 1, row + near); r++) {
      for (let c = 0; c < L; c++) {
        const other = r * L + c;
        const [u, v] = place(other);
        if (other !== site && (u - x) ** 2 + (v - y) ** 2 <= reach * reach + 1e-6) found.push(other);
      }
    }
    return found;
  });
}

/** Takes the atoms out one by one, and joins each new gap to the networks that it touches. */
function prepare(p: Params): Sheet {
  const next = random(p.sample);
  const order = Array.from({ length: SITES }, (_, i) => i);
  for (let i = SITES - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  const neighbours = neighboursWithin(Number(p.reach));

  const parent = Array.from({ length: SITES }, (_, i) => i);
  const size = new Array<number>(SITES).fill(1);
  const left = Array.from({ length: SITES }, (_, i) => i % L === 0);
  const right = Array.from({ length: SITES }, (_, i) => i % L === L - 1);
  const empty = new Array<boolean>(SITES).fill(false);
  const root = (i: number): number => {
    let r = i;
    while (parent[r] !== r) r = parent[r] = parent[parent[r]!]!;
    return r;
  };

  const largest = [0];
  let connectedAt = SITES;
  order.forEach((site, k) => {
    empty[site] = true;
    for (const other of neighbours[site]!) {
      if (!empty[other]) continue;
      const a = root(site);
      const b = root(other);
      if (a === b) continue;
      parent[b] = a;
      size[a] = size[a]! + size[b]!;
      left[a] = left[a]! || left[b]!;
      right[a] = right[a]! || right[b]!;
    }
    const r = root(site);
    largest.push(Math.max(largest[k]!, size[r]!));
    if (connectedAt === SITES && left[r] && right[r]) connectedAt = k + 1;
  });
  return { order, neighbours, largest, connectedAt };
}

/**
 * The network to show, walked from gap to gap: one that reaches across, or else the largest.
 * Each link joins a gap to the one from which it was reached.
 */
function shownNetwork({ order, neighbours }: Sheet, gaps: number) {
  const empty = new Set(order.slice(0, gaps));
  const seen = new Set<number>();
  let best: { sites: number[]; links: Array<readonly [number, number]> } = { sites: [], links: [] };
  for (const start of empty) {
    if (seen.has(start)) continue;
    seen.add(start);
    const sites = [start];
    const links: Array<readonly [number, number]> = [];
    for (let i = 0; i < sites.length; i++) {
      for (const other of neighbours[sites[i]!]!) {
        if (!empty.has(other) || seen.has(other)) continue;
        seen.add(other);
        sites.push(other);
        links.push([sites[i]!, other]);
      }
    }
    if (sites.some((i) => i % L === 0) && sites.some((i) => i % L === L - 1)) return { sites, links };
    if (sites.length > best.sites.length) best = { sites, links };
  }
  return best;
}

const percent = (n: number) => (100 * n) / SITES;

const sketch = (): ReadonlyArray<SketchLayer> => [
  { role: "primary", points: [[0, 3], [1.5, 3.8], [3, 3], [4.5, 3.8], [6, 2.9], [7.5, 2.1], [9, 2.9], [10.5, 2.1], [12, 3]] },
  { role: "secondary", points: [[1.5, 0.8], [3, 0], [4.5, 0.8]] },
  { role: "secondary", points: [[8.5, 0.6], [10, 0]] },
  { role: "secondary", points: [[8, 5.6], [9.5, 5], [11, 5.6]] },
];

export default defineLab<Params, State>({
  id: "gap-network",
  kind: "demo",
  unit: "Chapter 1.1 · The Third Pillar of Physics",
  title: "When Do the Gaps Connect?",
  subtitle: "Take atoms out of a sheet, one after another, and watch the gaps join into a network that suddenly reaches from side to side.",
  tags: ["Percolation", "Disorder", "Simulation"],
  sketch,

  defaultParams: { target: 60, reach: "1", sample: 1 },
  controls: [
    { kind: "slider", key: "target", label: "Take out up to", unit: "%", min: 5, max: 70, step: 1, digits: 0 },
    {
      kind: "segmented",
      key: "reach",
      label: "A gap reaches",
      options: [
        { value: "1", label: "1 spacing" },
        { value: "2", label: "2 spacings" },
        { value: "3", label: "3 spacings" },
      ],
      resetsSimulation: true,
    },
    { kind: "slider", key: "sample", label: "Sample number", min: 1, max: 20, step: 1, digits: 0, resetsSimulation: true },
  ],

  steps: [
    {
      id: "islands",
      title: "Islands",
      prose:
        "Every atom that is taken out leaves a gap. Two gaps are connected if they are next to each other. Up to a third of the atoms are taken out here, and the gaps form islands. The largest one is blue. Nothing reaches from the left side to the right.",
      patch: { target: 33, reach: "1", sample: 1 },
    },
    {
      id: "switch",
      title: "The Switch",
      prose:
        "Now go on to 60%. Watch the largest network near one half. A few more gaps join islands that were already large, and suddenly there is a way across. No single gap is special. In a very large sheet of this kind the switch comes at exactly 50%.",
      patch: { target: 60, reach: "1", sample: 1 },
    },
    {
      id: "samples",
      title: "Another Sample",
      prose:
        "This is the same experiment with other random numbers. The picture is different, and so is the moment of the switch, by a few per cent. Try more sample numbers. One run is only one sample: for a result that you can trust, you need many samples, and larger sheets.",
      patch: { target: 60, reach: "1", sample: 7 },
    },
    {
      id: "reach",
      title: "Gaps That Reach Further",
      prose:
        "In a real material a gap disturbs the electrons around it, so two gaps can feel each other without being neighbours. Let each one reach three spacings. Now far fewer are needed. In a very large sheet the switch comes at about 12%, near one place in eight.",
      patch: { target: 25, reach: "3", sample: 1 },
    },
  ],

  dt: 1, // one atom
  stepsPerFrame: 1,

  init: (p) => ({ gaps: 0, sheet: prepare(p) }),
  step(s, p) {
    const wanted = Math.round((p.target / 100) * SITES);
    return s.gaps === wanted ? s : { ...s, gaps: s.gaps + Math.sign(wanted - s.gaps) };
  },

  views({ gaps, sheet }): ReadonlyArray<ViewDescriptor> {
    const across = gaps >= sheet.connectedAt;
    const network = shownNetwork(sheet, gaps);
    const inNetwork = new Set(network.sites);
    const tone = across ? "force" : "primary";
    const items: Scene2DItem[] = [];
    for (const site of sheet.order.slice(gaps)) items.push({ type: "body", at: place(site), tone: "muted", size: "sm" });
    for (const [a, b] of network.links) items.push({ type: "curve", points: [place(a), place(b)], tone, emphasis: "strong" });
    for (const site of sheet.order.slice(0, gaps)) {
      items.push({ type: "body", at: place(site), tone: inNetwork.has(site) ? tone : "secondary", size: "md" });
    }

    const x = percent(gaps);
    const grown = sheet.largest.slice(0, gaps + 1).map((n, k) => [percent(k), percent(n)] as const);
    return [
      {
        kind: "scene2d",
        id: "sheet",
        title: "The Sheet, Seen from Above",
        caption: "Small grey dots are atoms, large dots are gaps. The largest network is blue. One that reaches from left to right is red",
        domain: { x: [-1, L + 0.5], y: [-1, (L - 1) * ROW + 1] },
        axisLabels: { x: "distance (atom spacings)", y: "" },
        items,
      },
      {
        kind: "plot2d",
        id: "growth",
        title: "The Largest Network",
        caption: "Its size, in per cent of all places. It stays small, then takes in nearly all the gaps. The vertical line marks the moment when it first reached across",
        domain: { x: [0, 70], y: [0, 70] },
        axisLabels: { x: "atoms taken out (%)", y: "size (%)" },
        series: [
          { label: "All gaps", points: [[0, 0], [70, 70]], tone: "muted", style: "dashed" },
          { label: "Largest network", points: grown, tone: "primary" },
          ...(across ? [{ points: [[percent(sheet.connectedAt), 0], [percent(sheet.connectedAt), 70]] as const, tone: "force" as const, style: "dashed" as const }] : []),
        ],
        markers: [{ at: [x, percent(sheet.largest[gaps]!)], tone }],
      },
    ];
  },

  meters({ gaps, sheet }) {
    const across = gaps >= sheet.connectedAt;
    return [
      { id: "gaps", label: "Atoms taken out", value: percent(gaps).toFixed(1), unit: "%" },
      { id: "share", label: "Gaps in the largest network", value: gaps ? ((100 * sheet.largest[gaps]!) / gaps).toFixed(0) : "0", unit: "%" },
      { id: "across", label: "From left to right", value: across ? "connected" : "not connected", tone: across ? "ok" : "neutral" },
      { id: "first", label: "First connected at", value: across ? percent(sheet.connectedAt).toFixed(1) : "–", unit: across ? "%" : undefined },
    ];
  },

  challenges: [
    {
      id: "how-it-grows",
      kicker: "Concept check · Growth",
      question: "Atoms are taken out one by one, at a steady rate. How does the largest network grow?",
      setupPatch: { target: 65, reach: "1", sample: 3 },
      choices: [
        { id: "steady", text: "Steadily, in step with the number of gaps that are made." },
        { id: "sudden", text: "Slowly for a long time, then very quickly." },
        { id: "slower", text: "Quickly at first, then more and more slowly." },
      ],
      correctId: "sudden",
      explanation:
        "At first a new gap is usually alone, or joins a small island. Later the islands are large and close together, and one new gap can join two of them. So the network grows in jumps, and most of the growth happens near one concentration. Physicists call this percolation. In a larger sheet the change is sharper still.",
    },
    {
      id: "look-at-one",
      kicker: "Concept check · Many together",
      question: "You are given the exact properties of one single gap. Can you tell from them at which concentration the sheet connects?",
      setupPatch: { target: 30, reach: "2", sample: 2 },
      choices: [
        { id: "yes", text: "Yes. The sheet is only many copies of the same gap." },
        { id: "no", text: "No. It depends on all the gaps together." },
        { id: "average", text: "Yes, if the gap is an average one of its kind." },
      ],
      correctId: "no",
      explanation:
        "It depends on how far the gaps reach and on how they lie together. The single gap tells you how far it reaches, and that matters: with two spacings the switch comes near 22%, with one spacing at 50%. But the switch itself is a property of all the gaps together. You have to put them on a grid and look, by simulation or, in a few simple cases, by an exact proof.",
    },
  ],

  notes: [
    {
      heading: "What This Has to Do with a Real Material",
      paragraphs: [
        "In a single layer of titanium disulphide, each missing atom leaves a small magnetic moment. Calculations by Shrestha Dutta and Rudra Banerjee (Physical Review B, 2026) show that the sheet conducts with one spin direction only when these gaps form a connected network, at about one place in eight.",
        "This demo is not that calculation. It knows nothing about electrons or magnetism. The atoms are points on a triangular grid, the gaps are chosen at random, and their reach is set by hand. It shows only why there is a sudden switch, and why it depends on the reach.",
      ],
    },
    {
      heading: "Where the Switch Comes",
      paragraphs: [
        "In a very large sheet the switch happens at one sharp concentration. With a reach of one spacing it is exactly one half, which can be proved. With two spacings it is about 22%, and with three about 12%. These two were found with a simulation of 160 000 places.",
        "The sheet here has only 784 places. That is why the moment differs from sample to sample, by about four per cent of all places up or down for a reach of one spacing.",
      ],
      equationLatex: "x_{\\mathrm{c}} = \\tfrac{1}{2} \\quad \\text{(neighbours only, very large sheet)}",
    },
    {
      heading: "How the Computer Finds a Network",
      paragraphs: [
        "It cannot just look. It starts at one gap and writes down all gaps that this one reaches. Then it does the same for each gap on the list, and leaves out those that it has already seen. When the list is finished, it holds one complete network. This is an algorithm of the kind that Chapter 1 describes: a starting value, a loop, and a rule for stopping.",
      ],
    },
  ],
});
