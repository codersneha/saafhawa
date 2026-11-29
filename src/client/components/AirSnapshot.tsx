/**
 * Shows the current reading: CPCB AQI, category, dominant pollutant, smog-trap state and the
 * cigarette equivalent, followed by what it means for this household and where the data came from.
 */
import type { ReactElement } from "react";
import type { Language, PlanFacts, Pollutant, SmogTrap } from "../../shared/types";
import { CATEGORY_STYLE } from "../lib/labels";
import { formatObserved } from "../lib/time";

const POLLUTANT_NAMES: Record<Pollutant, string> = {
  pm25: "PM2.5",
  pm10: "PM10",
  no2: "NO₂",
  o3: "O₃",
  so2: "SO₂",
  co: "CO",
};

const TRAP_TEXT: Record<SmogTrap["level"], string> = {
  high: "High: still air under a low inversion layer is trapping smog near the ground.",
  moderate: "Moderate: weak mixing, so smog lingers through the night and early morning.",
  low: "Low: wind and mixing are dispersing pollution.",
};

type Air = PlanFacts["air"];

/** The headline number: CPCB AQI with its category word, symbol and colour. */
function AqiBadge({ cpcb }: Pick<Air, "cpcb">): ReactElement {
  const style = CATEGORY_STYLE[cpcb.category];
  return (
    <div className={`aqi-badge tone-${style.tone}`}>
      <span className="aqi-number">{cpcb.aqi}</span>
      <span className="aqi-label">
        <span aria-hidden="true">{style.symbol} </span>
        {cpcb.category}
      </span>
      <span className="aqi-scale">CPCB AQI (India)</span>
    </div>
  );
}

/** The supporting numbers as a description list. */
function ReadingMetrics({ air, smogTrap }: { air: Air; smogTrap: SmogTrap | null }): ReactElement {
  const rows: [string, ReactElement | string][] = [
    [
      "PM2.5, 24-hour average",
      <>
        {air.pm25Avg24h} µg/m³ <span className="muted">({air.whoMultiple}× WHO guideline)</span>
      </>,
    ],
    [
      "Breathing this air for a day",
      <>
        ≈ {air.cigarettes} cigarettes <span className="muted">(Berkeley Earth estimate)</span>
      </>,
    ],
    ["Main pollutant", POLLUTANT_NAMES[air.cpcb.dominant]],
    ["US EPA AQI", air.usAqi === null ? "Not available" : String(air.usAqi)],
  ];
  if (smogTrap) rows.push(["Smog-trap risk, next 12 h", TRAP_TEXT[smogTrap.level]]);
  return (
    <dl className="metrics">
      {rows.map(([term, detail]) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd>{detail}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Where the numbers came from and how the AQI was computed. */
function SourceNote({ source, observedAt }: Pick<Air, "source" | "observedAt">): ReactElement {
  return (
    <p className="source">
      Source:{" "}
      <a href={source.url} target="_blank" rel="noopener noreferrer">
        {source.name}
      </a>
      , {source.kind === "modelled" ? "modelled" : "station"} data for {formatObserved(observedAt)}{" "}
      local time. AQI computed with the CPCB method (24-h averages for PM and NO₂/SO₂, 8-h for
      O₃/CO).
    </p>
  );
}

interface Props {
  facts: PlanFacts;
  briefing: string;
  lang: Language;
}

/** Live reading: CPCB AQI as the headline, with source, timestamp and who it affects. */
export function AirSnapshot({ facts, briefing, lang }: Props): ReactElement {
  const { air, advisory, smogTrap, place } = facts;
  return (
    <section className="card snapshot" aria-labelledby="snapshot-title">
      <h2 id="snapshot-title">Air in {place.name} right now</h2>
      <div className="snapshot-grid">
        <AqiBadge cpcb={air.cpcb} />
        <ReadingMetrics air={air} smogTrap={smogTrap} />
      </div>
      <p className="briefing" lang={lang}>
        {briefing}
      </p>
      <h3>What it means for your household</h3>
      <p>{advisory.health}</p>
      <ul className="groups">
        {advisory.groups.map((g) => (
          <li key={g.group}>
            <strong>{g.group}:</strong> {g.guidance}
          </li>
        ))}
      </ul>
      <SourceNote source={air.source} observedAt={air.observedAt} />
    </section>
  );
}
