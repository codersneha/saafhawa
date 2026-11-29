/**
 * Root component: the place and household form, the plan request, and the results. Owns no
 * business logic; numbers come from the server engine.
 */
import { useEffect, useRef, useState, type ReactElement } from "react";
import type { Place, Profile } from "../shared/types";
import { PlanForm } from "./components/PlanForm";
import { PlanResults } from "./components/PlanResults";
import { useDoneLog } from "./lib/progress";
import { usePlan } from "./lib/usePlan";
import { loadSaved, save } from "./lib/storage";

/** Brand and tagline. */
function SiteHeader(): ReactElement {
  return (
    <header className="site-header">
      <div className="brand">
        <img src="/favicon.svg" alt="" width="36" height="36" />
        <div>
          <p className="brand-name">SaafHawa</p>
          <p className="tagline">Live winter-smog plans for Indian families and communities</p>
        </div>
      </div>
    </header>
  );
}

/** Data sources and the not-medical-advice note. */
function SiteFooter(): ReactElement {
  return (
    <footer className="site-footer">
      <p>
        Air data: Open-Meteo / Copernicus CAMS (modelled). AQI per CPCB National Air Quality Index.
        Guidance is general information, not medical advice.
      </p>
    </footer>
  );
}

/** What the results column says before the first plan. */
function EmptyState(): ReactElement {
  return (
    <section className="card empty">
      <h2>Your plan will appear here</h2>
      <p>
        You'll get the live CPCB AQI, the cleanest hours today, a low-emission routine, indoor air
        hacks and sustainable swaps, each with its impact on your family's exposure, CO₂ and money.
      </p>
    </section>
  );
}

/** Single-page app: household form on one side, live plan on the other. */
export function App(): ReactElement {
  const [saved] = useState(loadSaved);
  const [place, setPlace] = useState<Place | null>(saved.place);
  const [profile, setProfile] = useState<Profile>(saved.profile);
  const { plan, error, loading, request } = usePlan();
  const resultsRef = useRef<HTMLHeadingElement>(null);
  const tracker = useDoneLog();

  useEffect(() => {
    save({ profile, place });
  }, [profile, place]);
  useEffect(() => {
    if (plan) resultsRef.current?.focus();
  }, [plan]);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <SiteHeader />
      <main id="main" className="layout">
        <PlanForm
          place={place}
          profile={profile}
          loading={loading}
          error={error}
          onPlace={setPlace}
          onProfile={setProfile}
          onSubmit={() => void request(place, profile)}
        />
        <div className="results" aria-busy={loading} aria-live="polite">
          {!plan && !loading && <EmptyState />}
          {plan && (
            <PlanResults
              plan={plan}
              language={profile.language}
              tracker={tracker}
              headingRef={resultsRef}
            />
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
