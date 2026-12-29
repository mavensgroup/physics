import { useId } from "react";
import { backToCourseHref } from "../../routing";
import { GlobalBar, PAGE_TITLE_ID, PageBar } from "../Chrome";
import { useLectureMode } from "../lab/useLectureMode";
import { useAttempts } from "../questions/useAttempts";
import { Typeset } from "../Typeset";
import type { ClassQuestion, CourseManifest, CourseUnit } from "../types";
import { Button } from "../ui/Button";
import { classAttempts, letter } from "./guess";

/**
 * One question to settle in class. At home a student commits to a guess and a reason; in lecture view the same page is
 * the slide for the vote, and shows nobody's guess. The answer is nowhere on the site, on purpose.
 */
export function ClassPage({
  course,
  allCourses,
  unit,
  ask,
}: {
  course: CourseManifest;
  allCourses: ReadonlyArray<CourseManifest>;
  unit: CourseUnit;
  ask: ClassQuestion;
}) {
  const { attempts, saved, write, forget } = useAttempts(course.id, classAttempts(unit.id));
  const [lecture, setLecture] = useLectureMode();
  const id = useId();
  const picked = ask.choices.indexOf(attempts.guess ?? "");

  return (
    <>
      {!lecture && <GlobalBar courses={allCourses} currentCourse={course} />}
      {!lecture && (
        <PageBar title={ask.title} back={{ href: backToCourseHref(course.id), label: course.title }} />
      )}
      <main className="page">
        <div className="class-page">
          <header>
            <p className="kicker">In class · {unit.number}</p>
            <h1 id={PAGE_TITLE_ID}><Typeset text={ask.title} /></h1>
          </header>
          {ask.question.map((p) => <p key={p} className="lead"><Typeset text={p} /></p>)}
          {ask.code && <pre><code>{ask.code}</code></pre>}

          {lecture ? (
            <ol className="class-choices">
              {ask.choices.map((c, i) => (
                <li key={c} className="choice" data-locked><strong>{letter(i)}</strong><span><Typeset text={c} /></span></li>
              ))}
            </ol>
          ) : (
            <fieldset>
              <legend>What do you say?</legend>
              <div className="choices">
                {ask.choices.map((c, i) => (
                  <label key={c} className="choice" data-selected={picked === i || undefined}>
                    <input type="radio" name={id} checked={picked === i} onChange={() => write("guess", c)} />
                    <span><strong>{letter(i)}</strong> <Typeset text={c} /></span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {!lecture && picked < 0 && <p className="class-note">Guess first. A wrong guess is worth more than none.</p>}
          {!lecture && picked >= 0 && (
            <>
              <div className="text-field">
                <label htmlFor={`${id}-why`}>Why? One sentence is enough.</label>
                <textarea id={`${id}-why`} rows={2} value={attempts.why ?? ""} onChange={(e) => write("why", e.target.value)} />
              </div>
              <div className="class-note" role="status">
                <p><strong>You say {letter(picked)}. Bring it to class.</strong> The answer is not on this site. There we vote, argue, and find out together.</p>
                <p>Ask an AI too, if you like, and bring what it says. Do you already know the answer? Then bring the reason: that is what we argue about.</p>
              </div>
              <div className="text-field">
                <label htmlFor={`${id}-after`}>After class: what settled it?</label>
                <textarea id={`${id}-after`} rows={2} value={attempts.after ?? ""} onChange={(e) => write("after", e.target.value)} />
              </div>
              <p className="class-kept">
                {saved ? "Kept in this browser, and seen by nobody else." : "This browser isn’t saving what you write. Copy it before you leave."}{" "}
                <button type="button" className="link" onClick={forget}>Clear it</button>
              </p>
            </>
          )}
          <div className="class-lecture">
            <Button variant={lecture ? "text" : "tonal"} icon={lecture ? "collapse" : "expand"} onClick={() => {
                setLecture(!lecture);
                window.scrollTo({ top: 0, behavior: "instant" });
              }}>
              {lecture ? "Leave lecture view" : "Lecture view"}
            </Button>
          </div>
        </div>
      </main>
    </>
  );
}
