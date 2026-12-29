import { useCallback, useEffect, useRef, useState } from "react";
import { EMPTY_RECORD, labRecordKey, loadLabRecord, saveLabRecord, type LabRecord } from "../progress";

/** A student's answers and log for one lab, kept in this browser and in step across tabs. */
export function useLabRecord(courseId: string, labId: string) {
  const key = labRecordKey(courseId, labId);
  const [record, setRecord] = useState<LabRecord>(() => loadLabRecord(key));
  const [saved, setSaved] = useState(true);
  const latest = useRef({ record, saved });
  latest.current = { record, saved };

  useEffect(() => {
    // A null key means another tab cleared the whole store
    const onStorage = (e: StorageEvent) => {
      if (e.key === key || e.key === null) setRecord(loadLabRecord(key));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [key]);

  const update = useCallback(
    (change: (current: LabRecord) => LabRecord) => {
      // Start from what is stored, so work done in another tab is never overwritten
      const current = latest.current.saved ? loadLabRecord(key) : latest.current.record;
      const next = change(current);
      if (next === current) return;
      const ok = saveLabRecord(key, next);
      latest.current = { record: next, saved: ok };
      setRecord(next);
      setSaved(ok);
    },
    [key],
  );

  const forget = useCallback(() => setRecord(EMPTY_RECORD), []);

  return { record, saved, update, forget };
}
