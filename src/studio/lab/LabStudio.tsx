import { useCallback, useEffect, useMemo, useState } from "react";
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
  const tabs = [
    { id: "workbench", label: isDemo ? "Explore" : "Workbench" },
    { id: "predict", label: isDemo ? "Concept check" : "Predict" },
    { id: "theory", label: "Theory" },
    ...(isDemo ? [] : [{ id: "log", label: "Log", count: entries.length }]),
  ];
  const tab = tabs.find((t) => t.id === requestedTab)?.id ?? "workbench";
  const hrefFor = (id: string) => labHref(course.id, lab.id, id === "workbench" ? undefined : id);

  const following = tabs[tabs.findIndex((t) => t.id === tab) + 1];
  const nextTab = following && { label: following.label, href: hrefFor(following.id) };

  // Lecture view belongs to the workbench; leaving the tab leaves it too
  useEffect(() => {
    if (tab !== "workbench") setLecture(false);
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
    const verdict = answer.choiceId === challenge.correctId ? "Verified" : "Revised after check";
    const chosen = challenge.choices.find((c) => c.id === answer.choiceId)?.text ?? answer.choiceId;
    record(
      { summary: `${challenge.kicker}: ${verdict}`, detail: `Committed to: "${chosen}"` },
      { [challengeId]: { ...answer, committed: true } },
    );
  };

  const hasWork = entries.length > 0 || Object.keys(answers).length > 0;
  const clearWork = (hasWork || profile.name || profile.rollNo) && (
    <ClearWork
      onClearLab={() => {
        clearLab(course.id, lab.id);
        forget();
      }}
      onClearAll={() => {
        clearAllWork();
        forget();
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
          back={{ href: backToCourseHref(course.id), label: "Course", to: course.title }}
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
          />
        )}
        {tab === "predict" && (
          <PredictView
            lab={lab}
            answers={answers}
            onPick={(id, choiceId) => update((w) => ({ ...w, answers: { ...w.answers, [id]: { choiceId, committed: false } } }))}
            onCommit={commit}
            onTest={(patch) => {
              setParams((prev) => ({ ...prev, ...patch }) as ParamRecord);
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
