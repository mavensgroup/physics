import { useState } from "react";
import { GlobalBar, LocalLabBar, type StudioTab } from "./Chrome";
import { MathTex } from "./MathTex";
import { loadStudentProfile, markCompleted, saveStudentProfile, type StudentProfile } from "./progress";
import { Workbench, type SnapshotEntry } from "./Workbench";
import type { AnyMechanicsLab, CourseManifest, ParamRecord } from "./types";

export function LabStudio({
  course,
  allCourses,
  lab,
}: {
  course: CourseManifest;
  allCourses: ReadonlyArray<CourseManifest>;
  lab: AnyMechanicsLab;
}) {
  const [tab, setTab] = useState<StudioTab>("workbench");
  const [params, setParams] = useState<ParamRecord>(
    () =>
      ({
        ...lab.defaultParams,
        ...(lab.steps?.[0]?.patch ?? {}),
      }) as ParamRecord,
  );
  const [workbenchKey, setWorkbenchKey] = useState<number>(0);
  const [profile, setProfile] = useState<StudentProfile>(loadStudentProfile);

  const [picked, setPicked] = useState<Record<string, string>>({});
  const [committed, setCommitted] = useState<Record<string, boolean>>({});
  const [logs, setLogs] = useState<SnapshotEntry[]>([]);

  const updateProfile = (patch: Partial<StudentProfile>) => {
    const next = { ...profile, ...patch };
    setProfile(next);
    saveStudentProfile(next);
  };

  const appendLog = (entry: SnapshotEntry) => {
    setLogs((prev) => [entry, ...prev]);
    markCompleted(course.id, lab.id);
  };

  const loadPresetIntoWorkbench = (patch: Partial<ParamRecord>) => {
    setParams((prev) => ({ ...prev, ...patch }) as ParamRecord);
    setWorkbenchKey((k) => k + 1);
    setTab("workbench");
  };

  const downloadMarkdownLog = () => {
    const lines = [
      `# ${course.title} — Verification & Audit Report`,
      `- **Module:** ${lab.title} (${lab.unit})`,
      `- **Student Name:** ${profile.name.trim() || "(not entered)"}`,
      `- **Reg. / Roll No.:** ${profile.rollNo.trim() || "(not entered)"}`,
      `- **Exported:** ${new Date().toISOString()}`,
      "",
      "## Recorded Predictions & Invariant Audits",
      ...logs.map((l, idx) => `${idx + 1}. **[${l.timestamp}] ${l.summary}**  \n   ${l.detail}`),
      "",
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${course.id}-${lab.id}-verification-log.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <GlobalBar courses={allCourses} currentCourse={course} />
      <LocalLabBar
        courseId={course.id}
        courseTitle={course.title}
        kind={lab.kind}
        unit={lab.unit}
        title={lab.title}
        tab={tab}
        onTab={setTab}
        logCount={logs.length}
      />

      <main className="st-lab-main">
        {tab === "workbench" && (
          <>
            <div className="st-lab-intro">
              <p>{lab.subtitle}</p>
            </div>
            <Workbench
              key={workbenchKey}
              lab={lab}
              params={params}
              onChangeParams={(patch) => setParams((prev) => ({ ...prev, ...patch }) as ParamRecord)}
              onLogSnapshot={appendLog}
            />
          </>
        )}

        {tab === "audit" && (
          <div className="st-reading-sheet">
            {lab.challenges.map((ch) => {
              const choiceId = picked[ch.id];
              const isLocked = Boolean(committed[ch.id]);
              const isCorrect = choiceId === ch.correctId;

              return (
                <article key={ch.id} className="st-audit-card">
                  <span className="st-unit-pill">{ch.kicker}</span>
                  <h2>{ch.question}</h2>
                  {ch.mathLatex && <MathTex latex={ch.mathLatex} display />}

                  <div className="st-choices" role="radiogroup" aria-label={ch.question}>
                    {ch.choices.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className="st-choice"
                        data-selected={choiceId === opt.id}
                        disabled={isLocked}
                        onClick={() => setPicked((p) => ({ ...p, [ch.id]: opt.id }))}
                      >
                        {opt.text}
                      </button>
                    ))}
                  </div>

                  {!isLocked ? (
                    <div className="st-presets">
                      <button
                        type="button"
                        className="st-btn st-btn-primary"
                        disabled={!choiceId}
                        onClick={() => {
                          if (!choiceId) return;
                          setCommitted((c) => ({ ...c, [ch.id]: true }));
                          const chosenText =
                            ch.choices.find((o) => o.id === choiceId)?.text ?? choiceId;
                          appendLog({
                            timestamp: new Date().toLocaleTimeString("en-GB", { hour12: false }),
                            summary: `Prediction Gate — ${ch.kicker}: ${
                              choiceId === ch.correctId ? "Verified" : "Revised after check"
                            }`,
                            detail: `Committed to: "${chosenText}"`,
                          });
                        }}
                      >
                        Commit Prediction to Unlock Test
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="st-feedback" data-correct={isCorrect}>
                        <strong>
                          {isCorrect
                            ? "Prediction matches physical law. "
                            : "Prediction falsified — inspect why: "}
                        </strong>
                        {ch.explanation}
                      </div>
                      <div className="st-presets">
                        <button
                          type="button"
                          className="st-btn st-btn-primary"
                          onClick={() => loadPresetIntoWorkbench(ch.setupPatch)}
                        >
                          Test This Exact Setup in Workbench
                        </button>
                      </div>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {tab === "notes" && (
          <div className="st-reading-sheet">
            {lab.notes.map((sec) => (
              <article key={sec.heading} className="st-note-block">
                <h2>{sec.heading}</h2>
                {sec.paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
                {sec.equationLatex && <MathTex latex={sec.equationLatex} display />}
              </article>
            ))}
          </div>
        )}

        {tab === "log" && (
          <div className="st-reading-sheet">
            <article className="st-note-block st-print-sheet">
              <h2>Verification & Audit Report</h2>
              <p>
                Fill in your details once (saved locally in this browser), record your predictions
                and invariant-drift snapshots, then export as Markdown or Print-to-PDF for upload to
                Google Classroom / SRM Portal.
              </p>

              <div className="st-profile-row">
                <label className="st-input-group">
                  <span>Student Name</span>
                  <input
                    type="text"
                    className="st-text-input"
                    placeholder="e.g. Ananya Sharma"
                    value={profile.name}
                    onChange={(e) => updateProfile({ name: e.target.value })}
                  />
                </label>
                <label className="st-input-group">
                  <span>Registration / Roll Number</span>
                  <input
                    type="text"
                    className="st-text-input"
                    placeholder="e.g. RA2611003010042"
                    value={profile.rollNo}
                    onChange={(e) => updateProfile({ rollNo: e.target.value })}
                  />
                </label>
              </div>

              {logs.length === 0 ? (
                <p>
                  No snapshots recorded yet. Commit a hypothesis in{" "}
                  <strong>Prediction & Audit</strong> or click <strong>Record to Log</strong> in the
                  Workbench.
                </p>
              ) : (
                <>
                  <div className="st-presets st-no-print">
                    <button
                      type="button"
                      className="st-btn st-btn-primary"
                      onClick={() => window.print()}
                    >
                      Print / Save PDF
                    </button>
                    <button type="button" className="st-btn" onClick={downloadMarkdownLog}>
                      Download Markdown (.md)
                    </button>
                  </div>
                  <table className="st-log-table">
                    <thead>
                      <tr>
                        <th>Time</th>
                        <th>Event</th>
                        <th>Telemetry / Observation</th>
                      </tr>
                    </thead>
                    <tbody>
                      {logs.map((entry, idx) => (
                        <tr key={idx}>
                          <td>{entry.timestamp}</td>
                          <td>{entry.summary}</td>
                          <td>{entry.detail}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}
            </article>
          </div>
        )}
      </main>
    </>
  );
}
