import { useCallback, useEffect, useRef, useState } from "react";
import type { LogEntry } from "../progress";
import type { AnyMechanicsLab, ParamRecord } from "../types";
import { Typeset } from "../Typeset";
import { withMinus, withUnit } from "../typesetText";
import { Button, IconButton } from "../ui/Button";
import { ToggleGroup } from "../ui/ToggleGroup";
import { ControlPanel } from "./ControlPanel";
import { dataFile, download } from "./download";
import { Figure } from "./Figure";
import { GuidePanel } from "./GuidePanel";
import type { NextTab } from "./nextTab";
import { useSimulation } from "./useSimulation";

const prefersStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Workbench({
  lab,
  params,
  onParams,
  stepIndex,
  onStepIndex,
  lecture,
  onLecture,
  onRecord,
  nextTab,
  prediction,
}: {
  lab: AnyMechanicsLab;
  params: ParamRecord;
  onParams: (next: ParamRecord) => void;
  stepIndex: number;
  onStepIndex: (index: number) => void;
  lecture: boolean;
  onLecture: (on: boolean) => void;
  onRecord: (entry: Omit<LogEntry, "at">) => void;
  nextTab?: NextTab;
  /** The line that leads back to the prediction: one still to make, or one being tested. */
  prediction?: { href: string; waiting: boolean; onOpen: () => void; onSkip: () => void };
}) {
  const steps = lab.steps ?? [];
  const activeStep = steps[stepIndex];
  const [lens, setLens] = useState(activeStep?.lens ?? lab.lenses?.[0]?.id ?? "default");
  // A demo starts still, so that the class can say what will happen. A simulation waits for its prediction
  const runsOnEnter = (index: number) => index !== 0 && !steps[index]?.pauseOnEnter && !prefersStill();
  const testing = prediction?.waiting === false;
  const sim = useSimulation(
    lab,
    params,
    lens,
    testing ? !prefersStill() : activeStep ? runsOnEnter(stepIndex) : !prediction?.waiting && !prefersStill(),
  );
  const skip = () => {
    prediction?.onSkip();
    sim.setRunning(!prefersStill());
  };

  const change = (patch: Partial<ParamRecord>, restart: boolean) => {
    const next = { ...params, ...patch } as ParamRecord;
    onParams(next);
    sim.apply(next, restart);
  };

  const goToStep = (index: number) => {
    const target = steps[index];
    if (!target) return;
    onStepIndex(index);
    if (target.lens) setLens(target.lens);
    change(target.patch, true);
    sim.setRunning(runsOnEnter(index));
  };

  // Left and right arrows change the step, so a presenter remote works in class
  const onArrow = useRef<(delta: number) => void>(() => {});
  onArrow.current = (delta) => goToStep(stepIndex + delta);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") onArrow.current(1);
      if (e.key === "ArrowLeft" || e.key === "PageUp") onArrow.current(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const [recorded, setRecorded] = useState(false);
  useEffect(() => {
    if (!recorded) return;
    const timer = setTimeout(() => setRecorded(false), 1600);
    return () => clearTimeout(timer);
  }, [recorded]);

  const record = useCallback(() => {
    onRecord({
      summary: `Workbench snapshot (${Object.entries(params).map(([k, v]) => `${k}=${v}`).join(", ")})`,
      detail: sim.meters.map((m) => `${m.label}: ${m.value}${m.unit ? ` ${m.unit}` : ""}`).join(" · "),
    });
    setRecorded(true);
  }, [onRecord, params, sim.meters]);

  return (
    <>
      {prediction && !lecture && (
        <div className="prediction-line" role="note">
          <p>
            {prediction.waiting ? "What do you expect to see? " : "Does it do what you expected? "}
            <a className="link" href={prediction.href} onClick={prediction.onOpen}>
              {prediction.waiting ? "Predict first" : "Back to your prediction"}
            </a>
          </p>
          {prediction.waiting && <Button variant="text" onClick={skip}>Skip</Button>}
        </div>
      )}
    <div className="workbench">
      {activeStep && (
        <GuidePanel
          steps={steps}
          index={stepIndex}
          onStep={goToStep}
          // In class, one click too many must not leave the simulation
          onward={lecture ? undefined : nextTab}
        />
      )}

      <section className="stage" aria-label="Simulation">
        <div className="stage-bar">
          <div className="transport">
            <Button
              variant="filled"
              icon={sim.running ? "pause" : "play"}
              onClick={() => {
                if (prediction?.waiting) prediction.onSkip();
                sim.setRunning(!sim.running);
              }}
            >
              {sim.running ? "Pause" : "Run"}
            </Button>
            <IconButton icon="stepForward" label={lab.movesPerSecond ? "One step" : "Advance one frame"} disabled={sim.running} onClick={sim.stepOnce} />
            <IconButton icon="reset" label="Restart" onClick={() => sim.apply(params, true)} />
          </div>

          {lab.lenses && lab.lenses.length > 1 && (
            <ToggleGroup
              label="Representation"
              options={lab.lenses.map((l) => ({ value: l.id, label: l.label }))}
              value={lens}
              onChange={setLens}
            />
          )}

          <div className="stage-actions">
            {lab.kind === "exercise" && (
              <Button icon={recorded ? "check" : undefined} onClick={record}>
                <span aria-live="polite">{recorded ? "Recorded" : "Record"}</span>
              </Button>
            )}
            {lab.data && !lecture && (
              <Button
                icon="download"
                title="Download the numbers of this run, since the last restart"
                onClick={() => {
                  const run = sim.readData();
                  download(`${lab.id}.csv`, dataFile(lab, run.params, run.rows, window.location.href), "text/csv");
                }}
              >
                Data
              </Button>
            )}
            <IconButton
              icon={lecture ? "collapse" : "expand"}
              label={lecture ? "Leave lecture view" : "Lecture view"}
              onClick={() => {
                // In class, the simulation never waits
                if (!lecture && prediction?.waiting) skip();
                onLecture(!lecture);
              }}
            />
          </div>
        </div>

        <div className="figures">
          {sim.figures.map((meta, i) => (
            <Figure key={`${meta.id}:${meta.kind}`} index={i} meta={meta} subscribe={sim.subscribe} />
          ))}
        </div>

        <dl className="meters">
          {sim.meters.map((m) => (
            <div key={m.id}>
              <dt><Typeset text={m.label} /></dt>
              <dd data-tone={m.tone}>
                <Typeset text={withMinus(m.value)} />
                {m.unit && <small>{withUnit("", m.unit)}</small>}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <ControlPanel lab={lab} params={params} onChange={change} />
    </div>
    </>
  );
}
