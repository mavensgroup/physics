import { useCallback, useEffect, useRef, useState } from "react";
import type { AnyMechanicsLab, MeterReading, ParamRecord, SemanticTone, ViewDescriptor } from "../types";

export interface LegendEntry {
  label: string;
  tone: SemanticTone;
  dashed: boolean;
}

/** The parts of a view that appear as text around the drawing. */
export interface FigureMeta {
  id: string;
  kind: ViewDescriptor["kind"];
  title: string;
  caption: string;
  legend: ReadonlyArray<LegendEntry>;
}

type ViewListener = (view: ViewDescriptor) => void;
export type SubscribeToView = (index: number, listener: ViewListener) => () => void;

const FRAME_MS = 1000 / 60;
const METER_INTERVAL_MS = 85;

function describe(view: ViewDescriptor): FigureMeta {
  const lines = view.kind === "plot2d" ? [...view.series, ...(view.horizontalRules ?? [])] : [];
  return {
    id: view.id,
    kind: view.kind,
    title: view.title,
    caption: view.caption,
    legend: lines.flatMap((l) =>
      l.label ? [{ label: l.label, tone: l.tone, dashed: l.style === "dashed" }] : [],
    ),
  };
}

/**
 * Runs one lab. State lives in refs and each frame goes straight to the figures that
 * subscribed, so React only re-renders when visible text changes.
 */
export function useSimulation(lab: AnyMechanicsLab, params: ParamRecord, lens: string, startRunning: boolean) {
  const paramsRef = useRef(params);
  paramsRef.current = params;
  const lensRef = useRef(lens);
  lensRef.current = lens;

  const [first] = useState(() => {
    const state = lab.init(params);
    return { state, views: lab.views(state, params, lens), meters: lab.meters(state, params) };
  });
  const stateRef = useRef<unknown>(first.state);
  const viewsRef = useRef<ReadonlyArray<ViewDescriptor>>(first.views);
  const listeners = useRef(new Set<{ index: number; listener: ViewListener }>());

  const [figures, setFigures] = useState<ReadonlyArray<FigureMeta>>(() => first.views.map(describe));
  const figuresKey = useRef("");
  const [meters, setMeters] = useState<ReadonlyArray<MeterReading>>(first.meters);
  const [running, setRunning] = useState(startRunning);

  const publishViews = useCallback(() => {
    const views = lab.views(stateRef.current, paramsRef.current, lensRef.current);
    viewsRef.current = views;
    const next = views.map(describe);
    const key = JSON.stringify(next);
    if (key !== figuresKey.current) {
      figuresKey.current = key;
      setFigures(next);
    }
    for (const { index, listener } of listeners.current) {
      const view = views[index];
      if (view) listener(view);
    }
  }, [lab]);

  const publish = useCallback(() => {
    publishViews();
    setMeters(lab.meters(stateRef.current, paramsRef.current));
  }, [lab, publishViews]);

  const advance = useCallback(
    (frames: number) => {
      for (let i = 0; i < frames * (lab.movesPerSecond ? 1 : lab.stepsPerFrame); i++) {
        stateRef.current = lab.step(stateRef.current, paramsRef.current, lab.dt);
      }
    },
    [lab],
  );

  useEffect(publish, [publish, lens]);

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let previous = performance.now();
    let owed = 0;
    let metersAt = 0;
    const interval = lab.movesPerSecond ? 1000 / lab.movesPerSecond : FRAME_MS;
    const tick = (now: number) => {
      // Advance by elapsed time, so 60 Hz and 120 Hz screens show the same physics at the same speed
      owed += Math.min(100, Math.max(0, now - previous)) / interval;
      previous = now;
      const frames = Math.floor(owed + 0.1);
      if (frames > 0) {
        owed -= frames;
        advance(frames);
        publishViews();
        if (now - metersAt > METER_INTERVAL_MS) {
          metersAt = now;
          setMeters(lab.meters(stateRef.current, paramsRef.current));
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      setMeters(lab.meters(stateRef.current, paramsRef.current));
    };
  }, [running, lab, advance, publishViews]);

  const subscribe = useCallback<SubscribeToView>((index, listener) => {
    const entry = { index, listener };
    listeners.current.add(entry);
    const current = viewsRef.current[index];
    if (current) listener(current);
    return () => void listeners.current.delete(entry);
  }, []);

  return {
    figures,
    meters,
    running,
    setRunning,
    subscribe,
    /** Applies new parameters, optionally restarting from the initial state. */
    apply(next: ParamRecord, restart: boolean) {
      paramsRef.current = next;
      if (restart) stateRef.current = lab.init(next);
      publish();
    },
    stepOnce() {
      advance(1);
      publish();
    },
  };
}
