/**
 * Today's progress on the plan and the day streak, read from the done tracker.
 */
import type { ReactElement } from "react";
import type { Action } from "../../shared/types";
import type { DoneTracker } from "../lib/progress";

interface Props {
  actions: Action[];
  tracker: DoneTracker;
}

/** Today's tally of ticked actions, CO₂ they saved and the day streak. Stored in this browser only. */
export function ProgressCard({ actions, tracker }: Props): ReactElement {
  const doneActions = actions.filter((a) => tracker.done.has(a.id));
  const co2 = doneActions
    .filter((a) => a.impact.metric === "co2")
    .reduce((sum, a) => sum + a.impact.value, 0);
  const streakText = tracker.streak === 1 ? "1-day streak" : `${tracker.streak}-day streak`;
  return (
    <section className="card progress" aria-labelledby="progress-title">
      <h2 id="progress-title">Today's progress</h2>
      <p role="status" className="progress-line">
        <strong>
          {doneActions.length} of {actions.length}
        </strong>{" "}
        actions done
        {co2 > 0 && <> · {Math.round(co2 * 10) / 10} kg CO₂ avoided</>}
        {tracker.streak > 0 && <> · {streakText}</>}
      </p>
      <meter
        className="progress-meter"
        min={0}
        max={Math.max(actions.length, 1)}
        value={doneActions.length}
        aria-label="Actions done today"
      />
      <p className="muted small">
        Tick actions below as your family does them. Ticks stay on this device and reset each day.
      </p>
    </section>
  );
}
