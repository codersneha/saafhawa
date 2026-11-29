/**
 * Hook that requests a plan and tracks its loading, error and result state.
 */
import { useCallback, useState } from "react";
import type { Place, PlanResponse, Profile } from "../../shared/types";
import { fetchPlan, messageOf } from "./api";

const NO_PLACE = "Choose a city from the list or use your location first.";

/** The latest plan, its error and loading state, and the function that requests a new one. */
export interface PlanState {
  plan: PlanResponse | null;
  error: string;
  loading: boolean;
  request: (place: Place | null, profile: Profile) => Promise<void>;
}

/** Fetches a plan and tracks loading and error state. Only the latest answer is kept. */
export function usePlan(): PlanState {
  const [plan, setPlan] = useState<PlanResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const request = useCallback(async (place: Place | null, profile: Profile): Promise<void> => {
    if (!place) {
      setError(NO_PLACE);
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
  }, []);

  return { plan, error, loading, request };
}
