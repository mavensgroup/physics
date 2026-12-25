import type { ReactNode } from "react";
import type { LogEntry, StudentProfile } from "../progress";
import { Typeset } from "../Typeset";
import { Button } from "../ui/Button";

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });

export function LogView({
  entries,
  profile,
  onProfile,
  onDownload,
  saved,
  footer,
}: {
  entries: ReadonlyArray<LogEntry>;
  profile: StudentProfile;
  onProfile: (patch: Partial<StudentProfile>) => void;
  onDownload: () => void;
  /** False when this browser refuses to keep the work. */
  saved: boolean;
  footer?: ReactNode;
}) {
  return (
    <article className="log">
      <h2>Verification report</h2>
      <p className="no-print">
        Your answers, log and details are saved in this browser only. Export the report as a PDF or
        Markdown file to submit it.
      </p>
      {!saved && (
        <p className="notice no-print" data-tone="warn" role="alert">
          This browser isn’t saving your work. Export your report before you leave this page.
        </p>
      )}

      <div className="profile">
        <label className="text-field">
          Name
          <input
            type="text"
            autoComplete="name"
            value={profile.name}
            onChange={(e) => onProfile({ name: e.target.value })}
          />
        </label>
        <label className="text-field">
          Registration number
          <input type="text" value={profile.rollNo} onChange={(e) => onProfile({ rollNo: e.target.value })} />
        </label>
      </div>

      {entries.length === 0 ? (
        <p>Nothing recorded yet. Commit a prediction, or press Record in the workbench.</p>
      ) : (
        <>
          <div className="log-actions no-print">
            <Button variant="filled" onClick={() => window.print()}>Print or save PDF</Button>
            <Button onClick={onDownload}>Download Markdown</Button>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Event</th>
                  <th>Observation</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e, i) => (
                  <tr key={i}>
                    <td>{formatTime(e.at)}</td>
                    <td><Typeset text={e.summary} /></td>
                    <td><Typeset text={e.detail} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {footer && <div className="reading-footer no-print">{footer}</div>}
    </article>
  );
}
