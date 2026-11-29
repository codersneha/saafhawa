import { useCallback, useState } from "react";
import type { Place, PlanResponse, Profile } from "../../shared/types";
import { fetchPlan, messageOf } from "./api";

const NO_PLACE = "Choose a city from the list or use your location first.";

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
