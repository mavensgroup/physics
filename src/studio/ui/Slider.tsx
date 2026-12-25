import type { CSSProperties } from "react";
import { Typeset } from "../Typeset";
import { withMinus, withUnit } from "../typesetText";

export function Slider({
  label,
  value,
  min,
  max,
  step,
  digits,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  digits: number;
  unit?: string;
  onChange: (value: number) => void;
}) {
  const percent = (v: number) => ((v - min) / Math.max(1e-9, max - min)) * 100;
  const signed = min < 0 && max > 0;
  const zero = percent(signed ? 0 : min);
  const at = percent(value);
  const vars = {
    "--from": `${Math.min(zero, at)}%`,
    "--to": `${Math.max(zero, at)}%`,
    "--zero": `${zero}%`,
  } as CSSProperties;

  // toFixed can yield "-0.00" after stepping back to zero
  const digitsText = (Math.abs(value) < step / 2 ? 0 : value).toFixed(digits);
  const readout = withUnit(withMinus(digitsText), unit);

  // Labs may start between steps. Let the handle sit there, and snap once the student moves it.
  const onGrid = Math.abs((value - min) / step - Math.round((value - min) / step)) < 1e-6;
  const snap = (v: number) =>
    Number(Math.min(max, min + Math.round((v - min) / step) * step).toFixed(10));

  return (
    <label className="field" style={vars}>
      <span className="field-head">
        <Typeset text={label} />
        <output>{readout}</output>
      </span>
      <span className="slider-box">
        <input
          type="range"
          className="slider"
          min={min}
          max={max}
          step={onGrid ? step : "any"}
          value={value}
          aria-label={label}
          aria-valuetext={readout}
          onChange={(e) => onChange(snap(Number(e.target.value)))}
        />
        {signed && <span className="slider-zero" aria-hidden="true" />}
      </span>
    </label>
  );
}
