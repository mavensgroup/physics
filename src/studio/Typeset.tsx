import { toRuns } from "./typesetText";

export function Typeset({ text }: { text: string }) {
  return (
    <span>
      {toRuns(text).map((run, i) => (run.sub ? <sub key={i}>{run.text}</sub> : run.text))}
    </span>
  );
}
