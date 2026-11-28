import type { Action, Language, Pillar } from "../../shared/types";
import { PILLAR_LABELS } from "../lib/labels";

interface Props {
  actions: Action[];
  why: Record<string, string>;
  lang: Language;
}

const COST_LABEL: Record<Action["cost"], string> = {
  free: "Free",
  low: "Low cost",
  invest: "One-time investment",
};

const PILLARS: Pillar[] = ["routine", "indoor", "alternative"];

/** The three pillars of the challenge, each action with its reason and computed impact. */
export function ActionList({ actions, why, lang }: Props) {
  return (
    <>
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
                <li key={a.id} className="action">
                  <h3>{a.title}</h3>
                  <p lang={why[a.id] ? lang : "en"}>{why[a.id] ?? a.why}</p>
                  <p className="impact">
                    <span className="impact-label">Your impact:</span> {a.impact.text}
                    <span className="muted"> (estimate)</span>
                  </p>
                  <p className={`cost cost-${a.cost}`}>{COST_LABEL[a.cost]}</p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
