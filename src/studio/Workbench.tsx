import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useAppearance } from "../theme/ThemeProvider";
import { MathTex } from "./MathTex";
import { renderViewDescriptor, type CameraAngles3D } from "./renderDescriptor";
import type { AnyMechanicsLab, LabControl, MeterReading, ParamRecord, ViewDescriptor } from "./types";

export interface SnapshotEntry {
  timestamp: string;
  summary: string;
  detail: string;
}

export function Workbench({
  lab,
  params,
  onChangeParams,
  onLogSnapshot,
}: {
  lab: AnyMechanicsLab;
  params: ParamRecord;
  onChangeParams: (patch: Partial<ParamRecord>, resetSim: boolean) => void;
  onLogSnapshot: (entry: SnapshotEntry) => void;
}) {
  const { palette } = useAppearance();
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [lens, setLens] = useState<string>(
    () => lab.steps?.[0]?.lens ?? lab.lenses?.[0]?.id ?? "default",
  );
  const [running, setRunning] = useState<boolean>(() => !lab.steps?.[0]?.pauseOnEnter);

  const simRef = useRef<unknown>(null);
  const paramsRef = useRef<ParamRecord>(params);
  paramsRef.current = params;

  // Unified 3D interactive orbit camera owned entirely by the Studio shell
  const cameraRef = useRef<CameraAngles3D>({ azimuth: -0.62, elevation: 0.44 });
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  const canvasRefs = useRef<Array<HTMLCanvasElement | null>>([]);

  const [initialViewsAndMeters] = useState(() => {
    const initial = lab.init(params);
    simRef.current = initial;
    return {
      views: lab.views(initial, params, lens),
      meters: lab.meters(initial, params),
    };
  });

  const [viewHeaders, setViewHeaders] = useState<
    ReadonlyArray<Pick<ViewDescriptor, "id" | "title" | "caption" | "kind">>
  >(() =>
    initialViewsAndMeters.views.map((v) => ({
      id: v.id,
      title: v.title,
      caption: v.caption,
      kind: v.kind,
    })),
  );
  const [meters, setMeters] = useState<ReadonlyArray<MeterReading>>(initialViewsAndMeters.meters);

  const activeStep = lab.steps?.[stepIdx];

  const drawCurrentFrame = useCallback(() => {
    if (simRef.current === null) {
      simRef.current = lab.init(paramsRef.current);
    }
    const descriptors = lab.views(simRef.current, paramsRef.current, lens);

    setViewHeaders((prev) => {
      if (
        prev.length === descriptors.length &&
        prev.every(
          (p, i) =>
            p.id === descriptors[i]?.id &&
            p.title === descriptors[i]?.title &&
            p.caption === descriptors[i]?.caption &&
            p.kind === descriptors[i]?.kind,
        )
      ) {
        return prev;
      }
      return descriptors.map((v) => ({ id: v.id, title: v.title, caption: v.caption, kind: v.kind }));
    });

    descriptors.forEach((desc, idx) => {
      const canvas = canvasRefs.current[idx];
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 4 || rect.height < 4) return;
      const dpr = window.devicePixelRatio || 1;
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.save();
      ctx.scale(dpr, dpr);
      renderViewDescriptor(ctx, rect.width, rect.height, desc, palette, cameraRef.current);
      ctx.restore();
    });
  }, [lab, lens, palette]);

  const resetSimulation = useCallback(
    (nextParams: ParamRecord) => {
      const fresh = lab.init(nextParams);
      simRef.current = fresh;
      setMeters(lab.meters(fresh, nextParams));
      drawCurrentFrame();
    },
    [lab, drawCurrentFrame],
  );

  const activateWalkthroughStep = useCallback(
    (idx: number) => {
      const steps = lab.steps;
      if (!steps || idx < 0 || idx >= steps.length) return;
      const target = steps[idx]!;
      setStepIdx(idx);
      if (target.lens) setLens(target.lens);
      const merged = { ...paramsRef.current, ...target.patch } as ParamRecord;
      paramsRef.current = merged;
      onChangeParams(target.patch, true);
      const fresh = lab.init(merged);
      simRef.current = fresh;
      setMeters(lab.meters(fresh, merged));
      setRunning(!target.pauseOnEnter);
    },
    [lab, onChangeParams],
  );

  useEffect(() => {
    const steps = lab.steps;
    if (!steps || steps.length < 2) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowRight") activateWalkthroughStep(Math.min(steps.length - 1, stepIdx + 1));
      if (e.key === "ArrowLeft") activateWalkthroughStep(Math.max(0, stepIdx - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lab.steps, stepIdx, activateWalkthroughStep]);

  useEffect(() => {
    drawCurrentFrame();
  }, [drawCurrentFrame]);

  useEffect(() => {
    if (!running) return;
    let rafId = 0;
    let lastMeterUpdate = 0;

    const tick = (now: number) => {
      if (simRef.current === null) {
        simRef.current = lab.init(paramsRef.current);
      }
      let nextState = simRef.current;
      for (let i = 0; i < lab.stepsPerFrame; i++) {
        nextState = lab.step(nextState, paramsRef.current, lab.dt);
      }
      simRef.current = nextState;
      drawCurrentFrame();

      if (now - lastMeterUpdate > 85) {
        setMeters(lab.meters(nextState, paramsRef.current));
        lastMeterUpdate = now;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [running, lab, drawCurrentFrame]);

  const handleControl = (ctrl: LabControl<ParamRecord>, rawValue: number | string) => {
    const updated = { ...params, [ctrl.key]: rawValue };
    paramsRef.current = updated;
    onChangeParams({ [ctrl.key]: rawValue }, Boolean(ctrl.resetsSimulation));
    if (ctrl.resetsSimulation) {
      resetSimulation(updated);
    } else {
      setMeters(lab.meters(simRef.current, updated));
      drawCurrentFrame();
    }
  };

  const handleRecordRun = () => {
    const meterText = meters.map((m) => `${m.label}: ${m.value}${m.unit ? " " + m.unit : ""}`).join(" · ");
    const paramText = Object.entries(params)
      .map(([k, v]) => `${k}=${v}`)
      .join(", ");
    onLogSnapshot({
      timestamp: new Date().toLocaleTimeString("en-GB", { hour12: false }),
      summary: `Workbench snapshot (${paramText})`,
      detail: meterText,
    });
  };

  return (
    <section className="st-workbench" aria-label="Simulation Workbench">
      {lab.steps && lab.steps.length > 0 && activeStep && (
        <div className="st-story-bar" aria-live="polite">
          <div className="st-story-body">
            <div className="st-story-steps" role="tablist" aria-label="Guided Explanation Steps">
              {lab.steps.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  className="st-step-dot"
                  aria-current={idx === stepIdx ? "step" : undefined}
                  onClick={() => activateWalkthroughStep(idx)}
                >
                  {idx + 1}. {s.title}
                </button>
              ))}
            </div>
            <h3>{activeStep.title}</h3>
            <p>{activeStep.prose}</p>
          </div>

          {activeStep.equationLatex && (
            <div className="st-story-eq">
              <MathTex latex={activeStep.equationLatex} />
            </div>
          )}

          <div className="st-story-nav">
            <span>
              Guided step {stepIdx + 1} of {lab.steps.length} (use ← / → arrow keys in lecture)
            </span>
            <div className="st-transport">
              <button
                type="button"
                className="st-btn"
                disabled={stepIdx === 0}
                onClick={() => activateWalkthroughStep(stepIdx - 1)}
              >
                ← Previous
              </button>
              <button
                type="button"
                className="st-btn st-btn-primary"
                disabled={stepIdx === lab.steps.length - 1}
                onClick={() => activateWalkthroughStep(stepIdx + 1)}
              >
                Next →
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="st-wb-top">
        <div className="st-transport">
          <button
            type="button"
            className="st-btn st-btn-primary"
            onClick={() => setRunning((r) => !r)}
          >
            {running ? "Pause" : "Run"}
          </button>
          <button
            type="button"
            className="st-btn"
            onClick={() => {
              if (simRef.current === null) simRef.current = lab.init(params);
              const stepped = lab.step(simRef.current, params, lab.dt * lab.stepsPerFrame);
              simRef.current = stepped;
              setMeters(lab.meters(stepped, params));
              drawCurrentFrame();
            }}
            disabled={running}
            title="Advance single frame while paused"
          >
            Step
          </button>
          <button type="button" className="st-btn" onClick={() => resetSimulation(params)}>
            Reset
          </button>
          {lab.kind === "exercise" && (
            <button type="button" className="st-btn" onClick={handleRecordRun}>
              Record to Log
            </button>
          )}
        </div>

        {lab.lenses && lab.lenses.length > 1 && (
          <div className="st-segmented" role="group" aria-label="Formalism Lens">
            {lab.lenses.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={lens === item.id}
                onClick={() => setLens(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="st-viewports" data-count={viewHeaders.length}>
        {viewHeaders.map((vh, idx) => (
          <div key={vh.id} className="st-viewport-frame">
            <div className="st-viewport-head">
              <span>{vh.title}</span>
              <span>{vh.caption}</span>
            </div>
            <div className="st-canvas-box">
              <canvas
                ref={(el) => {
                  canvasRefs.current[idx] = el;
                }}
                onPointerDown={
                  vh.kind === "scene3d"
                    ? (e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
                      }
                    : undefined
                }
                onPointerMove={
                  vh.kind === "scene3d"
                    ? (e) => {
                        if (!dragRef.current.active) return;
                        const dx = e.clientX - dragRef.current.lastX;
                        const dy = e.clientY - dragRef.current.lastY;
                        dragRef.current.lastX = e.clientX;
                        dragRef.current.lastY = e.clientY;
                        cameraRef.current = {
                          azimuth: cameraRef.current.azimuth - dx * 0.01,
                          elevation: Math.max(
                            -1.25,
                            Math.min(1.25, cameraRef.current.elevation + dy * 0.01),
                          ),
                        };
                        drawCurrentFrame();
                      }
                    : undefined
                }
                onPointerUp={
                  vh.kind === "scene3d"
                    ? () => {
                        dragRef.current.active = false;
                      }
                    : undefined
                }
              />
            </div>
          </div>
        ))}
      </div>

      <dl className="st-meters">
        {meters.map((m) => (
          <div key={m.id} className="st-meter" data-tone={m.tone ?? "neutral"}>
            <dt>{m.label}</dt>
            <dd>
              {m.value}
              {m.unit && <small>{m.unit}</small>}
            </dd>
          </div>
        ))}
      </dl>

      <div className="st-controls-panel">
        {lab.controls.map((ctrl) => {
          if (ctrl.kind === "segmented") {
            const current = String(params[ctrl.key] ?? "");
            return (
              <div key={ctrl.key}>
                <div className="st-control-head">
                  <span>{ctrl.label}</span>
                </div>
                <div className="st-segmented" role="group" aria-label={ctrl.label}>
                  {ctrl.options.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={current === opt.value}
                      onClick={() => handleControl(ctrl, opt.value)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            );
          }

          const val = Number(params[ctrl.key] ?? ctrl.min);
          const pct = ((val - ctrl.min) / Math.max(1e-9, ctrl.max - ctrl.min)) * 100;
          const fillVar = { "--fill": `${pct.toFixed(1)}%` } as CSSProperties;

          return (
            <label key={ctrl.key}>
              <div className="st-control-head">
                <span>{ctrl.label}</span>
                <output>
                  {val.toFixed(ctrl.digits)}
                  {ctrl.unit ? ` ${ctrl.unit}` : ""}
                </output>
              </div>
              <input
                type="range"
                className="st-slider"
                min={ctrl.min}
                max={ctrl.max}
                step={ctrl.step}
                value={val}
                style={fillVar}
                onChange={(e) => handleControl(ctrl, Number(e.target.value))}
              />
            </label>
          );
        })}
      </div>

      {lab.presets && lab.presets.length > 0 && (
        <div className="st-presets">
          <span className="st-presets-label">Quick setups:</span>
          {lab.presets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className="st-btn"
              onClick={() => {
                const merged = { ...params, ...preset.patch } as ParamRecord;
                paramsRef.current = merged;
                onChangeParams(preset.patch, true);
                resetSimulation(merged);
              }}
            >
              {preset.label}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
