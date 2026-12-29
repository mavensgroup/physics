import { attemptsKey, loadAttempts } from "../progress";
import type { ClassQuestion } from "../types";

/** Where a unit's class question keeps what the student wrote, beside the practice questions of that unit. */
export const classAttempts = (unitId: string) => `class/${unitId}`;

/** Choices are called by letter, so that a class can vote by hand. */
export const letter = (i: number) => String.fromCharCode(65 + i);

/** The letter that this student has guessed, if any. */
export function guessOf(courseId: string, unitId: string, ask: ClassQuestion): string | undefined {
  const i = ask.choices.indexOf(loadAttempts(attemptsKey(courseId, classAttempts(unitId))).guess ?? "");
  return i < 0 ? undefined : letter(i);
}
