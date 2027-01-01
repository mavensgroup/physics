import type { AnyMechanicsLab, ParamRecord } from "../types";

/** Hands the reader a text file, made on the spot. */
export function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * The numbers of one run as text. Every line that is not data begins with "#", so that Fortran, Python and gnuplot
 * can skip them all in the same way. The last of these lines names the columns.
 */
export function dataFile(lab: AnyMechanicsLab, params: ParamRecord, rows: ReadonlyArray<ReadonlyArray<number>>, address: string): string {
  const settings = lab.controls.map((c) => {
    const unit = c.kind === "slider" && c.unit ? ` ${c.unit}` : "";
    const chosen = c.kind === "segmented" ? c.options.find((o) => o.value === params[c.key])?.label : undefined;
    return `# ${c.label}: ${chosen ?? params[c.key]}${unit}`;
  });
  return [
    `# ${lab.title}`,
    `# ${address}`,
    ...settings,
    ...(lab.data?.note ? [`# ${lab.data.note}`] : []),
    `# ${(lab.data?.columns ?? []).join(", ")}`,
    // Twelve digits: more than any graph can show, without the last ones that are only rounding
    ...rows.map((r) => r.map((v) => String(Number(v.toPrecision(12)))).join(", ")),
    "",
  ].join("\n");
}
