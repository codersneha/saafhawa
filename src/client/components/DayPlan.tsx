/**
 * Morning, afternoon and evening plan built around the cleanest and dirtiest hours of the
 * forecast.
 */
import type { ReactElement } from "react";
import type { Language, Narrative, PlanFacts, PreferredSlot } from "../../shared/types";
import { CATEGORY_STYLE } from "../lib/labels";
import { formatWhen } from "../lib/time";
import { ForecastChart } from "./ForecastChart";

interface Props {
  facts: PlanFacts;
  dayPlan: Narrative["dayPlan"];
  hourly: { time: string; pm25: number | null }[];
  lang: Language;
}

const SLOT_TITLES: Record<PreferredSlot, string> = {
  morning: "Morning (6–10 AM)",
  afternoon: "Afternoon (11 AM–4 PM)",
  evening: "Evening (5–9 PM)",
};

/** Morning / afternoon / evening plan built on the hourly forecast. */
export function DayPlan({ facts, dayPlan, hourly, lang }: Props): ReactElement {
  const { windows, air } = facts;
  return (
    <section className="card" aria-labelledby="dayplan-title">
      <h2 id="dayplan-title">Your day, hour by hour</h2>
      <p className="lead">
        Cleanest hour: <strong>{formatWhen(windows.bestHour.time, air.observedAt)}</strong> (PM2.5{" "}
        {windows.bestHour.pm25}). Smoggiest:{" "}
        <strong>{formatWhen(windows.worstHour.time, air.observedAt)}</strong> (PM2.5{" "}
        {windows.worstHour.pm25}).
      </p>
      <ForecastChart
        hourly={hourly}
        bestTime={windows.bestHour.time}
        worstTime={windows.worstHour.time}
      />
      <ol className="slots">
        {windows.slots.map((s) => (
          <li key={s.slot} className="slot">
            <h3>{SLOT_TITLES[s.slot]}</h3>
            <p className={`chip tone-${CATEGORY_STYLE[s.category].tone}`}>
              <span aria-hidden="true">{CATEGORY_STYLE[s.category].symbol} </span>
              {s.category} · PM2.5 ≈ {s.avgPm25}
            </p>
            <p lang={lang}>{dayPlan[s.slot]}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
