/**
 * Headline totals if the household follows today's plan: exposure cut, CO₂ saved and money saved.
 */
import type { ReactElement } from "react";
import type { Totals } from "../../shared/types";

/** Headline totals if the household follows today's plan. */
export function ImpactSummary({ totals }: { totals: Totals }): ReactElement {
  return (
    <section className="card impact-summary" aria-labelledby="impact-title">
      <h2 id="impact-title">If you follow today's plan</h2>
      <dl className="totals">
        <div>
          <dt>Less PM2.5 breathed in today</dt>
          <dd>{totals.exposureCutPct}%</dd>
        </div>
        <div>
          <dt>CO₂ avoided per commute day</dt>
          <dd>{totals.co2KgPerDay} kg</dd>
        </div>
        <div>
          <dt>Money saved per month</dt>
          <dd>₹{totals.rupeesPerMonth.toLocaleString("en-IN")}</dd>
        </div>
      </dl>
      <p className="muted small">
        Estimates from a simple dose model (concentration × breathing rate × time) for one adult,
        using the free and low-cost actions above, with a filter running in the bedroom while you
        sleep. CO₂ and money assume switching a car commute to metro or bus.
      </p>
    </section>
  );
}
