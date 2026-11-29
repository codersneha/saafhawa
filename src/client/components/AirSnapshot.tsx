import type { ReactElement } from "react";
import type { Language, PlanFacts } from "../../shared/types";
import { CATEGORY_STYLE } from "../lib/labels";
import { formatObserved } from "../lib/time";

const POLLUTANT_NAMES: Record<string, string> = {
  pm25: "PM2.5",
  pm10: "PM10",
  no2: "NO₂",
  o3: "O₃",
  so2: "SO₂",
  co: "CO",
};

const TRAP_TEXT = {
  high: "High: still air under a low inversion layer is trapping smog near the ground.",
  moderate: "Moderate: weak mixing, so smog lingers through the night and early morning.",
  low: "Low: wind and mixing are dispersing pollution.",
};

/** Live reading: CPCB AQI as the headline, with source, timestamp and who it affects. */
export function AirSnapshot({
  facts,
  briefing,
  lang,
}: {
  facts: PlanFacts;
  briefing: string;
  lang: Language;
}): ReactElement {
  const { air, advisory, smogTrap, place } = facts;
  const style = CATEGORY_STYLE[air.cpcb.category];
  return (
    <section className="card snapshot" aria-labelledby="snapshot-title">
      <h2 id="snapshot-title">Air in {place.name} right now</h2>
      <div className="snapshot-grid">
        <div className={`aqi-badge tone-${style.tone}`}>
          <span className="aqi-number">{air.cpcb.aqi}</span>
          <span className="aqi-label">
            <span aria-hidden="true">{style.symbol} </span>
            {air.cpcb.category}
          </span>
          <span className="aqi-scale">CPCB AQI (India)</span>
        </div>
        <dl className="metrics">
          <div>
            <dt>PM2.5, 24-hour average</dt>
            <dd>
              {air.pm25Avg24h} µg/m³{" "}
              <span className="muted">({air.whoMultiple}× WHO guideline)</span>
            </dd>
          </div>
          <div>
            <dt>Breathing this air for a day</dt>
            <dd>
              ≈ {air.cigarettes} cigarettes <span className="muted">(Berkeley Earth estimate)</span>
            </dd>
          </div>
          <div>
            <dt>Main pollutant</dt>
            <dd>{POLLUTANT_NAMES[air.cpcb.dominant]}</dd>
          </div>
          <div>
            <dt>US EPA AQI</dt>
            <dd>{air.usAqi ?? "Not available"}</dd>
          </div>
          {smogTrap && (
            <div>
              <dt>Smog-trap risk, next 12 h</dt>
              <dd>{TRAP_TEXT[smogTrap.level]}</dd>
            </div>
          )}
        </dl>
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
      <p className="source">
        Source:{" "}
        <a href={air.source.url} target="_blank" rel="noopener noreferrer">
          {air.source.name}
        </a>
        , {air.source.kind === "modelled" ? "modelled" : "station"} data for{" "}
        {formatObserved(air.observedAt)} local time. AQI computed with the CPCB method (24-h
        averages for PM and NO₂/SO₂, 8-h for O₃/CO).
      </p>
    </section>
  );
}
