import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { backToCourseHref, labHref } from "../../routing";
import { GlobalBar, PageBar, PageHeader } from "../Chrome";
import {
  clearAllWork,
  clearLab,
  loadStudentProfile,
  markCompleted,
  saveStudentProfile,
  type Answer,
  type LogEntry,
  type StudentProfile,
} from "../progress";
import type { AnyMechanicsLab, CourseManifest, ParamRecord } from "../types";
import { ClearWork } from "./ClearWork";
import { LabPager } from "./LabPager";
import { formatTime, LogView } from "./LogView";
import { PredictView } from "./PredictView";
import { TheoryView } from "./TheoryView";
import { useLabRecord } from "./useLabRecord";
import { useLectureMode } from "./useLectureMode";
import { Workbench } from "./Workbench";

/** The one template every lab in every course is shown in. */
export function LabStudio({
  course,
  allCourses,
  labs,
  lab,
  tab: requestedTab,
}: {
  course: CourseManifest;
  allCourses: ReadonlyArray<CourseManifest>;
  labs: ReadonlyArray<AnyMechanicsLab>;
  lab: AnyMechanicsLab;
  tab?: string;
}) {
  const [params, setParams] = useState<ParamRecord>(
    () => ({ ...lab.defaultParams, ...lab.steps?.[0]?.patch }) as ParamRecord,
  );
  const [stepIndex, setStepIndex] = useState(0);
  const { record: work, saved, update, forget } = useLabRecord(course.id, lab.id);
  const { entries } = work;
  const [profile, setProfile] = useState<StudentProfile>(loadStudentProfile);
  const [lecture, setLecture] = useLectureMode();

  // Ignore saved answers to questions or choices that have since been edited out of the lab
  const answers = useMemo(() => {
    const current: Record<string, Answer> = {};
    for (const ch of lab.challenges) {
      const a = work.answers[ch.id];
      if (a && ch.choices.some((c) => c.id === a.choiceId)) current[ch.id] = a;
    }
    return current;
  }, [lab, work.answers]);

  const isDemo = lab.kind === "demo";
  const tabs = isDemo
    ? [
        { id: "workbench", label: "Explore" },
        { id: "predict", label: "Concept check" },
        { id: "theory", label: "Theory" },
      ]
    : [
        { id: "predict", label: "Predict" },
        { id: "workbench", label: "Workbench" },
        { id: "theory", label: "Theory" },
        { id: "log", label: "Log", count: entries.length },
      ];

  const undecided = lab.challenges.findIndex((c) => !answers[c.id]?.committed);
  const firstOpen = Math.max(0, lab.challenges.findIndex((c) => !answers[c.id]?.committed || answers[c.id]?.explained === false));
  const [challengeIndex, setChallengeIndex] = useState(firstOpen);
  // Where an address without a tab leads. Settled on arrival, so that committing the last prediction doesn't change the page
  const arrival = () => (isDemo || undecided < 0 ? "workbench" : "predict");
  const landing = useRef({ address: requestedTab, tab: arrival() });
  if (landing.current.address !== requestedTab) {
    landing.current = { address: requestedTab, tab: arrival() };
    if (!requestedTab) setChallengeIndex(firstOpen);
  }
  const tab = tabs.find((t) => t.id === requestedTab)?.id ?? landing.current.tab;
  const hrefFor = (id: string) => labHref(course.id, lab.id, isDemo && id === "workbench" ? undefined : id);

  // The prediction being tested, and whether the student chose to go on without predicting
  const [testing, setTesting] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const waiting = !isDemo && undecided >= 0 && !testing && !skipped;

  const following = tabs[tabs.findIndex((t) => t.id === tab) + 1];
  const nextTab = following && { label: following.label, href: hrefFor(following.id) };

  // Lecture view and a test belong to the workbench; leaving the tab leaves them too
  useEffect(() => {
    if (tab === "workbench") return;
    setLecture(false);
    setTesting(false);
  }, [tab, setLecture]);

  const record = useCallback(
    (entry: Omit<LogEntry, "at">, answered?: Record<string, Answer>) => {
      update((w) => ({
        answers: { ...w.answers, ...answered },
        entries: [{ at: new Date().toISOString(), ...entry }, ...w.entries],
      }));
      markCompleted(course.id, lab.id);
    },
    [course.id, lab.id, update],
  );

  const commit = (challengeId: string) => {
    const challenge = lab.challenges.find((c) => c.id === challengeId);
    const answer = answers[challengeId];
    if (!challenge || !answer) return;
    const chosen = challenge.choices.find((c) => c.id === answer.choiceId)?.text ?? answer.choiceId;
    record(
      { summary: `${challenge.kicker}: Committed`, detail: `Committed to: "${chosen}"` },
      { [challengeId]: { ...answer, committed: true, explained: false } },
    );
  };

  /** Opens the explanations of these predictions, and only now writes in the log whether they held. */
  const explain = useCallback(
    (ids: ReadonlyArray<string>) =>
      update((w) => {
        const open = lab.challenges.filter((c) => ids.includes(c.id) && w.answers[c.id]?.committed && w.answers[c.id]?.explained === false);
        if (open.length === 0) return w;
        const at = new Date().toISOString();
        const verdict = (c: (typeof open)[number]) => (w.answers[c.id]?.choiceId === c.correctId ? "Verified" : "Revised after check");
        return {
          answers: { ...w.answers, ...Object.fromEntries(open.map((c) => [c.id, { ...w.answers[c.id]!, explained: true }])) },
          entries: [...open.map((c) => ({ at, summary: `${c.kicker}: ${verdict(c)}`, detail: "Compared with the explanation" })), ...w.entries],
        };
      }),
    [lab, update],
  );

  // Whoever has been to the simulation may read the explanation
  useEffect(() => {
    if (tab === "workbench") explain(lab.challenges.map((c) => c.id));
  }, [tab, lab, explain]);

  const hasWork = entries.length > 0 || Object.keys(answers).length > 0;
  const clearWork = (hasWork || profile.name || profile.rollNo) && (
    <ClearWork
      onClearHere={() => {
        clearLab(course.id, lab.id);
        forget();
        setChallengeIndex(0);
      }}
      onClearAll={() => {
        clearAllWork();
        forget();
        setChallengeIndex(0);
        setProfile(loadStudentProfile());
      }}
    />
  );

  const downloadLog = () => {
    const lines = [
      `# ${course.title}: verification report`,
      `- **Module:** ${lab.title} (${lab.unit})`,
      `- **Student name:** ${profile.name.trim() || "(not entered)"}`,
      `- **Registration number:** ${profile.rollNo.trim() || "(not entered)"}`,
      `- **Exported:** ${new Date().toISOString()}`,
      "",
      "## Recorded predictions and observations",
      ...entries.map((l, i) => `${i + 1}. **[${formatTime(l.at)}] ${l.summary}**  \n   ${l.detail}`),
      "",
    ];
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${course.id}-${lab.id}-verification-log.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      {!lecture && <GlobalBar courses={allCourses} currentCourse={course} wide />}
      {!lecture && (
        <PageBar
          title={lab.title}
          back={{ href: backToCourseHref(course.id), label: course.title }}
          tabs={tabs}
          current={tab}
          hrefFor={hrefFor}
          wide
        />
      )}
      <main className="page page-wide">
        {!lecture && <PageHeader kicker={lab.unit} title={lab.title} lead={lab.subtitle} />}

        {tab === "workbench" && (
          <Workbench
            lab={lab}
            params={params}
            onParams={setParams}
            stepIndex={stepIndex}
            onStepIndex={setStepIndex}
            lecture={lecture}
            onLecture={setLecture}
            onRecord={record}
            nextTab={nextTab}
            prediction={
              testing || waiting
                ? {
                    href: hrefFor("predict"),
                    waiting,
                    onOpen: () => waiting && setChallengeIndex(undecided),
                    onSkip: () => setSkipped(true),
                  }
                : undefined
            }
          />
        )}
        {tab === "predict" && (
          <PredictView
            lab={lab}
            index={challengeIndex}
            onIndex={setChallengeIndex}
            answers={answers}
            workbenchHref={isDemo ? undefined : hrefFor("workbench")}
            onExplain={(id) => explain([id])}
            onPick={(id, choiceId) => update((w) => ({ ...w, answers: { ...w.answers, [id]: { choiceId, committed: false } } }))}
            onCommit={commit}
            onTest={(patch) => {
              setParams((prev) => ({ ...prev, ...patch }) as ParamRecord);
              setTesting(true);
              window.location.hash = hrefFor("workbench");
            }}
            footer={hasWork && clearWork}
          />
        )}
        {tab === "theory" && <TheoryView sections={lab.notes} />}
        {tab === "log" && (
          <LogView
            entries={entries}
            profile={profile}
            onProfile={(patch) => {
              const next = { ...profile, ...patch };
              setProfile(next);
              saveStudentProfile(next);
            }}
            onDownload={downloadLog}
            saved={saved}
            footer={clearWork}
          />
        )}
        {!lecture && <LabPager course={course} labs={labs} lab={lab} nextTab={nextTab} />}
      </main>
    </>
  );
}
