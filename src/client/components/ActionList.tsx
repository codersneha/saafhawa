/**
 * Lists the plan's actions for one pillar (routine, indoor, sustainable) with each action's
 * impact, its worked maths and a done checkbox.
 */
import type { ReactElement } from "react";
import type { Action, Language, Pillar } from "../../shared/types";
import { PILLAR_LABELS } from "../lib/labels";
import type { DoneTracker } from "../lib/progress";
import { ProgressCard } from "./ProgressCard";

interface Props {
  actions: Action[];
  why: Record<string, string>;
  lang: Language;
  tracker: DoneTracker;
}

const COST_LABEL: Record<Action["cost"], string> = {
  free: "Free",
  low: "Low cost",
  invest: "One-time investment",
};

const PILLARS: Pillar[] = ["routine", "indoor", "alternative"];

function ActionItem({
  item,
  why,
  lang,
  tracker,
}: { item: Action } & Omit<Props, "actions">): ReactElement {
  const done = tracker.done.has(item.id);
  return (
    <li className={done ? "action done" : "action"}>
      <h3>{item.title}</h3>
      <p lang={why[item.id] ? lang : "en"}>{why[item.id] ?? item.why}</p>
      <p className="impact">
        <span className="impact-label">Your impact:</span> {item.impact.text}
        <span className="muted"> (estimate)</span>
      </p>
      <details className="basis">
        <summary>How this is worked out</summary>
        <p>{item.impact.basis}</p>
      </details>
      <div className="action-footer">
        <p className={`cost cost-${item.cost}`}>{COST_LABEL[item.cost]}</p>
        <label className="done-toggle">
          <input type="checkbox" checked={done} onChange={() => tracker.toggle(item.id)} />I did
          this today
        </label>
      </div>
    </li>
  );
}

/** The three pillars of the challenge, each action with its reason, computed impact and the maths. */
export function ActionList({ actions, why, lang, tracker }: Props): ReactElement {
  return (
    <>
      <ProgressCard actions={actions} tracker={tracker} />
      {PILLARS.map((pillar) => {
        const list = actions.filter((a) => a.pillar === pillar);
        if (list.length === 0) return null;
        const { title, intro } = PILLAR_LABELS[pillar];
        return (
          <section key={pillar} className="card" aria-labelledby={`pillar-${pillar}`}>
            <h2 id={`pillar-${pillar}`}>{title}</h2>
            <p className="lead">{intro}</p>
            <ul className="actions">
              {list.map((a) => (
                <ActionItem key={a.id} item={a} why={why} lang={lang} tracker={tracker} />
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
