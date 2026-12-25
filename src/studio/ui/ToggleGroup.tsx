import { Typeset } from "../Typeset";

export function ToggleGroup({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: ReadonlyArray<{ value: string; label: string }>;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="toggle-group" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className="toggle"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
        >
          <Typeset text={o.label} />
        </button>
      ))}
    </div>
  );
}
