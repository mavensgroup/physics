import { useCallback, useEffect, useRef, useState } from "react";
import { attemptsKey, loadAttempts, saveAttempts, type Attempts } from "../progress";

/** What the student writes before opening the answers of one unit, kept in this browser and in step across tabs. */
export function useAttempts(courseId: string, unitId: string) {
  const key = attemptsKey(courseId, unitId);
  const [attempts, setAttempts] = useState<Attempts>(() => loadAttempts(key));
  const [saved, setSaved] = useState(true);
  const latest = useRef({ attempts, saved });
  latest.current = { attempts, saved };

  useEffect(() => {
    // A null key means another tab cleared the whole store
    const onStorage = (e: StorageEvent) => {
      if (e.key === key || e.key === null) setAttempts(loadAttempts(key));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [key]);

  const store = useCallback(
    (next: Attempts) => {
      const ok = saveAttempts(key, next);
      latest.current = { attempts: next, saved: ok };
      setAttempts(next);
      setSaved(ok);
    },
    [key],
  );

  const write = useCallback(
    (title: string, text: string) => {
      // Start from what is stored, so an answer written in another tab is never overwritten
      const { [title]: _, ...others } = latest.current.saved ? loadAttempts(key) : latest.current.attempts;
      store(text === "" ? others : { ...others, [title]: text });
    },
    [key, store],
  );

  const forget = useCallback(() => store({}), [store]);

  return { attempts, saved, write, forget };
}
