/**
 * Static myth-versus-fact cards about winter smog (plants, cloth masks, dawn walks, clear skies,
 * closed windows, sweeping, ozone purifiers), each in its own native disclosure.
 */
import type { ReactElement } from "react";
interface Myth {
  myth: string;
  fact: string;
}

/** Common winter-smog beliefs that lead families to the wrong choice, with what the evidence says. */
const MYTHS: readonly Myth[] = [
  {
    myth: "Indoor plants will clean the air",
    fact: "Plants help wellbeing, but a room would need hundreds of them to match one purifier or a filter fan. Studies that showed big effects used small sealed chambers, not homes.",
  },
  {
    myth: "A cloth or surgical mask is enough",
    fact: "They leak around the edges and let most fine PM2.5 through. A well-fitted N95 or FFP2 that seals on the face is what filters smog.",
  },
  {
    myth: "Early-morning walks are the healthiest",
    fact: "In winter the coldest hours often trap smog close to the ground, so dawn can be the smoggiest time. Check SaafHawa's cleanest hour, which is often the afternoon.",
  },
  {
    myth: "A clear sky means clean air",
    fact: "PM2.5 can be several times the WHO guideline with no visible haze. Go by the number, not the view.",
  },
  {
    myth: "Keep every window shut all day",
    fact: "Cooking fumes, moisture and CO₂ build up indoors. Seal up in the smoggiest hours and air the home briefly when outdoor air is cleanest.",
  },
  {
    myth: "Sweeping keeps the dust down",
    fact: "Dry sweeping throws fine dust back into the air. A damp mop or cloth traps it instead.",
  },
  {
    myth: "Ionisers and ozone generators purify the air",
    fact: "Ozone irritates the lungs, especially for children and people with asthma. Use a HEPA purifier or a filter fan instead.",
  },
];

/** Myth-or-fact cards for the indoor and routine choices families get wrong most often. */
export function MythBusters(): ReactElement {
  return (
    <section className="card myths" aria-labelledby="myths-title">
      <h2 id="myths-title">Smog myths, checked</h2>
      <p className="lead">
        Common beliefs that lead to the wrong choice, and what the evidence says.
      </p>
      <ul className="myth-list">
        {MYTHS.map(({ myth, fact }) => (
          <li key={myth}>
            <details>
              <summary>
                <span className="myth-tag">Myth</span> {myth}
              </summary>
              <p>
                <span className="fact-tag">Fact</span> {fact}
              </p>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
