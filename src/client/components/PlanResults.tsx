/**
 * Lays out a finished plan: snapshot, forecast, day plan, actions, totals, notice and chat.
 */
import { lazy, Suspense, type RefObject, type ReactElement } from "react";
import type { PlanResponse, Profile } from "../../shared/types";
import type { DoneTracker } from "../lib/progress";
import { ActionList } from "./ActionList";
import { AirSnapshot } from "./AirSnapshot";
import { CommunityNotice } from "./CommunityNotice";
import { DayPlan } from "./DayPlan";
import { ImpactSummary } from "./ImpactSummary";
import { MythBusters } from "./MythBusters";

const ChatPanel = lazy(() => import("./ChatPanel"));

interface Props {
  plan: PlanResponse;
  language: Profile["language"];
  tracker: DoneTracker;
  headingRef: RefObject<HTMLHeadingElement | null>;
}

/** Everything shown once a plan arrives: live air, totals, day plan, actions, myths, notice and chat. */
export function PlanResults({ plan, language, tracker, headingRef }: Props): ReactElement {
  const { facts, narrative } = plan;
  const lang = plan.ai.language;
  return (
    <>
      <h2 className="sr-only" tabIndex={-1} ref={headingRef}>
        Your plan for {facts.place.name}
      </h2>
      <p className={`ai-badge ${plan.ai.mode}`}>
        {plan.ai.mode === "gemini"
          ? `Explanations written by Google Gemini (${plan.ai.model ?? "model"}); every number is computed by SaafHawa.`
          : "AI is unavailable right now, so this plan uses SaafHawa's built-in guidance. All numbers are still live."}
      </p>
      <AirSnapshot facts={facts} briefing={narrative.briefing} lang={lang} />
      <ImpactSummary totals={facts.totals} />
      <DayPlan facts={facts} dayPlan={narrative.dayPlan} hourly={plan.hourly} lang={lang} />
      <ActionList actions={facts.actions} why={narrative.why} lang={lang} tracker={tracker} />
      <MythBusters />
      <CommunityNotice text={narrative.communityNotice} lang={lang} />
      <Suspense fallback={<p className="muted">Loading chat…</p>}>
        <ChatPanel
          language={language}
          context={{
            placeName: facts.place.name,
            cpcbAqi: facts.air.cpcb.aqi,
            category: facts.air.cpcb.category,
            pm25: facts.air.pm25Avg24h,
          }}
        />
      </Suspense>
    </>
  );
}
