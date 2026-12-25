import { useRef } from "react";
import { Button } from "../ui/Button";

/** Clearing cannot be undone, so it always asks first and says exactly what will go. */
export function ClearWork({ onClearLab, onClearAll }: { onClearLab: () => void; onClearAll: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const run = (action: () => void) => () => {
    dialog.current?.close();
    action();
  };

  return (
    <>
      <Button variant="text" onClick={() => dialog.current?.showModal()}>Clear my work…</Button>
      <dialog ref={dialog} className="dialog" aria-labelledby="clear-title">
        <h2 id="clear-title">Clear your work?</h2>
        <p>This can’t be undone. Export your report first if you still need it.</p>
        <p>
          <strong>This lab</strong> removes your answers and log for this lab.{" "}
          <strong>Everything</strong> removes your work in all labs, your progress, name and
          registration number. Use it when you finish on a shared computer.
        </p>
        <div className="dialog-actions">
          <Button variant="text" onClick={() => dialog.current?.close()}>Cancel</Button>
          <Button onClick={run(onClearLab)}>Clear this lab</Button>
          <Button onClick={run(onClearAll)}>Clear everything</Button>
        </div>
      </dialog>
    </>
  );
}
