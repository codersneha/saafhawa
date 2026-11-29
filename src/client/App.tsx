import { useEffect, useRef, useState } from "react";
import type { Place, PlanResponse, Profile } from "../shared/types";
import { LocationPicker } from "./components/LocationPicker";
import { PlanResults } from "./components/PlanResults";
import { ProfileForm } from "./components/ProfileForm";
import { fetchPlan, messageOf } from "./lib/api";
import { useDoneLog } from "./lib/progress";
import { loadSaved, save } from "./lib/storage";

function SiteHeader() {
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

function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>
        Air data: Open-Meteo / Copernicus CAMS (modelled). AQI per CPCB National Air Quality Index.
        Guidance is general information, not medical advice.
      </p>
    </footer>
  );
}

function EmptyState() {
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
export function App() {
  const [saved] = useState(loadSaved);
  const [place, setPlace] = useState<Place | null>(saved.place);
  const [profile, setProfile] = useState<Profile>(saved.profile);
  const [plan, setPlan] = useState<PlanResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const resultsRef = useRef<HTMLHeadingElement>(null);
  const tracker = useDoneLog();

  useEffect(() => save({ profile, place }), [profile, place]);
  useEffect(() => {
    if (plan) resultsRef.current?.focus();
  }, [plan]);

  const submit = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault();
    if (!place) {
      setError("Choose a city from the list or use your location first.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      setPlan(await fetchPlan(place, profile));
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <SiteHeader />
      <main id="main" className="layout">
        <form className="card form" onSubmit={submit} aria-labelledby="form-title" noValidate>
          <h1 id="form-title">Plan a cleaner-air day</h1>
          <p className="lead">
            Tell us where you live and how you live. We read today's air and build your plan.
          </p>
          <LocationPicker place={place} onChange={setPlace} />
          <ProfileForm profile={profile} onChange={setProfile} />
          <button
            type="submit"
            className="primary"
            disabled={loading}
            aria-describedby="privacy-note"
          >
            {loading ? "Reading live air data…" : "Get my plan"}
          </button>
          <p id="privacy-note" className="muted small">
            Your answers stay in this browser. The server stores nothing about you.
          </p>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
        </form>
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
