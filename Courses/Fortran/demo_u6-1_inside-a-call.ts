import { defineLab, type SketchLayer, type ViewDescriptor } from "../../src/studio/types";

type Params = { n: number; r: number };

/** One call that has begun and not ended, with its variables. `null` means that nothing has been put in yet. */
interface Call {
  name: "the program" | "choose" | "factorial";
  /** Where this call is in the program text. */
  lines: ReadonlyArray<number>;
  boxes: Record<string, number | null>;
  changed?: string;
  note?: string;
}

interface Moment {
  calls: ReadonlyArray<Call>;
  begun: number;
  printed?: number;
}

interface State {
  at: number;
  moments: ReadonlyArray<Moment>;
}

const text = ({ n, r }: Params) => [
  `write (*, *) choose(${n}, ${r})`,
  "",
  "function choose(n, r) result(ways)",
  "  ways = factorial(n)  &",
  "       / (factorial(r)  &",
  "       * factorial(n - r))",
  "end function choose",
  "",
  "function factorial(k) result(f)",
  "  f = 1",
  "  do i = 2, k",
  "    f = f * i",
  "  end do",
  "end function factorial",
];
const LINE = { write: [0], choose: [2], ways: [3, 4, 5], endChoose: [6], factorial: [8], one: [9], loop: [10], times: [11], endFactorial: [13] };

/** Runs the program as Fortran would, and keeps a picture of memory after every line. */
function follow({ n, r }: Params): Moment[] {
  const moments: Moment[] = [];
  const calls: Call[] = [];
  let begun = 0;
  const look = (printed?: number) =>
    void moments.push({ calls: calls.map((c) => ({ ...c, boxes: { ...c.boxes } })), begun, printed });
  const here = (change: Partial<Call>) => {
    calls[calls.length - 1] = { ...calls.at(-1)!, changed: undefined, ...change };
  };
  const put = (name: string, value: number, lines: ReadonlyArray<number>) => {
    here({ lines, changed: name, boxes: { ...calls.at(-1)!.boxes, [name]: value } });
    look();
  };

  const factorial = (k: number): number => {
    begun++;
    calls.push({ name: "factorial", lines: LINE.factorial, boxes: { k, i: null, f: null }, changed: "k" });
    look();
    let f = 1;
    put("f", f, LINE.one);
    let i = 2;
    put("i", i, LINE.loop);
    while (i <= k) {
      f *= i;
      put("f", f, LINE.times);
      i++;
      put("i", i, LINE.loop);
    }
    here({ lines: LINE.endFactorial, note: `gives back ${f}` });
    look();
    calls.pop();
    return f;
  };

  calls.push({ name: "the program", lines: LINE.write, boxes: {} });
  look();
  here({ note: `waits for choose(${n}, ${r})` });
  begun++;
  calls.push({ name: "choose", lines: LINE.choose, boxes: { n, r, ways: null } });
  look();

  const got: string[] = [];
  const [a, b, c] = [n, r, n - r].map((k) => {
    here({ lines: LINE.ways, note: [...got, `waits for factorial(${k})`].join(" · ") });
    const f = factorial(k);
    got.push(`factorial(${k}) gave ${f}`);
    here({ note: got.join(" · ") });
    look();
    return f;
  }) as [number, number, number];

  const ways = Math.trunc(a / (b * c)); // whole numbers, as in the program
  put("ways", ways, LINE.ways);
  here({ lines: LINE.endChoose, note: `gives back ${ways}` });
  look();
  calls.pop();
  here({ note: `got ${ways} and prints it` });
  look(ways);
  return moments;
}

const now = (s: State): Moment => s.moments[s.at]!;

const square = (x: number, y: number, w: number, h: number) =>
  [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]] as const;

const sketch = (): ReadonlyArray<SketchLayer> => [
  { role: "secondary", points: square(0, 0, 10, 6) },
  { role: "accent", points: square(1.6, 0.7, 7.7, 4) },
  { role: "primary", points: square(3.2, 1.4, 5.4, 2) },
];

export default defineLab<Params, State>({
  id: "inside-a-call",
  kind: "demo",
  unit: "Chapter 6.3 · What Happens in a Call",
  title: "Inside a Call",
  subtitle: "Follow choose(5, 2) line by line, and watch the boxes of each call appear, wait and vanish.",
  tags: ["Functions", "Arguments", "Local variables"],
  sketch,

  defaultParams: { n: 5, r: 2 },
  controls: [
    { kind: "slider", key: "n", label: "First argument n", min: 0, max: 6, step: 1, digits: 0, resetsSimulation: true },
    { kind: "slider", key: "r", label: "Second argument r", min: 0, max: 6, step: 1, digits: 0, resetsSimulation: true },
  ],

  steps: [
    {
      id: "one-line",
      title: "One Line, Many Steps",
      prose:
        "The program has one line: print choose(5, 2). Press the step button, beside Run, and go on until the first factorial begins. The program has not gone on to anything else. It waits in the middle of its line. Now choose waits too.",
      equationLatex: "\\binom{n}{r} = \\frac{n!}{r!\\,(n-r)!}",
      patch: { n: 5, r: 2 },
      pauseOnEnter: true,
    },
    {
      id: "own-boxes",
      title: "Every Call Has Its Own Boxes",
      prose:
        "Press Run. The function factorial is called three times. Each time it gets new boxes k, i and f, and at the end they are gone. Only one number comes back. Pause during the second call: f starts again from nothing, and choose still has its own n and r.",
      patch: { n: 5, r: 2 },
      pauseOnEnter: true,
    },
    {
      id: "no-pass",
      title: "A Loop That Does Nothing",
      prose:
        "Now choose(4, 0): in how many ways can no place be filled? Follow factorial(0). The loop would run from 2 to 0, so its body is never carried out, and f keeps the 1 it was given. That is right, because 0! = 1.",
      patch: { n: 4, r: 0 },
      pauseOnEnter: true,
    },
    {
      id: "wrong-order",
      title: "The Right Numbers in the Wrong Order",
      prose:
        "Someone has written choose(2, 5) in place of choose(5, 2). Look at the first boxes of choose: the first number goes to n and the second to r, whatever the writer had in mind. The compiler has no objection. The program prints 0, not 10.",
      patch: { n: 2, r: 5 },
      pauseOnEnter: true,
    },
  ],

  dt: 1, // one line of the program
  stepsPerFrame: 1,
  movesPerSecond: 1.5,

  init: (p) => ({ at: 0, moments: follow(p) }),
  step: (s) => (s.at + 1 < s.moments.length ? { ...s, at: s.at + 1 } : s),

  views(s, p): ReadonlyArray<ViewDescriptor> {
    const { calls } = now(s);
    const last = calls.length - 1;
    return [
      {
        kind: "code",
        id: "program",
        title: "The Program",
        caption: "Blue: this line is running. Grey: this line waits for an answer. Declarations are left out",
        lines: text(p),
        marks: calls.flatMap((c, i) => c.lines.map((line) => ({ line, tone: i === last ? ("primary" as const) : ("muted" as const) }))),
      },
      {
        kind: "boxes",
        id: "memory",
        title: "The Boxes in Memory",
        caption: "A dashed box has not been given a value yet",
        groups: calls.map((c, depth) => ({
          label: c.name,
          status: depth === last ? "running" : "waiting",
          note: c.note,
          depth,
          tone: depth === last ? "primary" : "muted",
          boxes: Object.entries(c.boxes).map(([label, value]) => ({
            label,
            value: value === null ? undefined : String(value),
            tone: depth === last && c.changed === label ? "primary" : undefined,
          })),
        })),
      },
    ];
  },

  meters(s) {
    const { calls, begun, printed } = now(s);
    return [
      { id: "step", label: "Step", value: `${s.at + 1} of ${s.moments.length}` },
      { id: "begun", label: "Calls begun", value: String(begun) },
      { id: "waiting", label: "Waiting now", value: String(calls.length - 1) },
      { id: "printed", label: "Printed", value: printed === undefined ? "nothing yet" : String(printed), tone: printed === undefined ? "neutral" : "ok" },
    ];
  },

  challenges: [
    {
      id: "which-boxes",
      kicker: "Concept check · Local variables",
      question:
        "choose(5, 2) has already received 120 from factorial(5). Now it calls factorial(2). What is in the box f when this second call begins?",
      setupPatch: { n: 5, r: 2 },
      choices: [
        { id: "kept", text: "120, left over from the first call." },
        { id: "new", text: "Nothing that you can rely on. It is a new box, and f = 1 has not run yet." },
        { id: "zero", text: "0, because Fortran sets every new variable to zero." },
      ],
      correctId: "new",
      explanation:
        "The boxes of the first call are gone, and only the number 120 came back. The second call gets new ones, and Fortran does not set them to zero. That is why the function needs the line f = 1. Variables that are saved are the exception, and the notes warn about them.",
    },
    {
      id: "who-waits",
      kicker: "Concept check · Waiting",
      question: "While factorial(3) is running, called by choose(5, 2), how many calls and programs are waiting for an answer?",
      setupPatch: { n: 5, r: 2 },
      choices: [
        { id: "none", text: "None. The program goes on with its next line in the meantime." },
        { id: "one", text: "One: choose." },
        { id: "two", text: "Two: choose waits for factorial, and the program waits for choose." },
      ],
      correctId: "two",
      explanation:
        "Whoever calls has to wait until the answer is there. choose cannot divide before it has all three factorials, and the program cannot print before it has the result of choose. Only the call at the bottom of the figure is running.",
    },
  ],

  notes: [
    {
      heading: "What Happens in a Call",
      paragraphs: [
        "The value of each argument is worked out first. For factorial(n − r) with n = 5 and r = 2, that is 3. Then the caller stops in the middle of its line, and the function begins with its own boxes.",
        "The function sees only the 3, under its own name k. It does not know that it came from n − r. When the function ends, the value of its result takes the place of the call, and the caller goes on from where it stopped.",
      ],
      equationLatex: "\\binom{5}{2} = \\frac{5!}{2!\\,3!} = \\frac{120}{2 \\times 6} = 10",
    },
    {
      heading: "Two Things the Figure Simplifies",
      paragraphs: [
        "The order of the three calls in one line is not fixed by the language. A compiler may work out factorial(r) before factorial(n). For these functions it makes no difference, since they change nothing outside themselves.",
        "A good compiler may also avoid some calls, for example by putting the lines of factorial straight into choose. The result must be the same as if everything had happened as shown here.",
      ],
    },
    {
      heading: "After the Loop",
      paragraphs: [
        "Look at i when a call of factorial ends. It is one more than k, or 2 if the loop made no pass. A counted loop stops when its counter has gone past the limit, so the counter is always one step too far afterwards.",
      ],
    },
  ],
});
