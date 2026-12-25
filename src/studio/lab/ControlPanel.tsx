import type { AnyMechanicsLab, LabControl, ParamRecord } from "../types";
import { Typeset } from "../Typeset";
import { Button } from "../ui/Button";
import { Slider } from "../ui/Slider";
import { ToggleGroup } from "../ui/ToggleGroup";

export function ControlPanel({
  lab,
  params,
  onChange,
}: {
  lab: AnyMechanicsLab;
  params: ParamRecord;
  onChange: (patch: Partial<ParamRecord>, restart: boolean) => void;
}) {
  const set = (c: LabControl<ParamRecord>, value: number | string) =>
    onChange({ [c.key]: value }, Boolean(c.resetsSimulation));

  return (
    <section className="controls" aria-label="Parameters">
      {lab.controls.map((c) =>
        c.kind === "slider" ? (
          <Slider key={c.key} {...rangeOf(c)} value={Number(params[c.key] ?? c.min)} onChange={(v) => set(c, v)} />
        ) : (
          <div key={c.key} className="field">
            <div className="field-head">
              <Typeset text={c.label} />
            </div>
            <ToggleGroup
              label={c.label}
              options={c.options}
              value={String(params[c.key] ?? "")}
              onChange={(v) => set(c, v)}
            />
          </div>
        ),
      )}

      {lab.presets && lab.presets.length > 0 && (
        <div className="presets">
          <h2>Starting points</h2>
          {lab.presets.map((p) => (
            <Button key={p.label} variant="text" icon="chevronRight" onClick={() => onChange(p.patch, true)}>
              <Typeset text={p.label} />
            </Button>
          ))}
        </div>
      )}
    </section>
  );
}

function rangeOf({ label, unit, min, max, step, digits }: Extract<LabControl<ParamRecord>, { kind: "slider" }>) {
  return { label, unit, min, max, step, digits };
}
