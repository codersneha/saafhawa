import type { ChatMessage, Language, Place, PlanResponse, Profile } from "../../shared/types";

/** Validated reading sent with chat questions so answers fit what the user sees. */
export interface ChatContext {
  placeName: string;
  cpcbAqi: number;
  category: PlanResponse["facts"]["air"]["cpcb"]["category"];
  pm25: number;
}

/** Error carrying a message that is safe to show to the user. */
export class ApiError extends Error {}

/** User-facing message for any thrown value. */
export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new ApiError("You seem to be offline. Check your connection and try again.");
  }
  const body = (await response.json().catch(() => ({}))) as { error?: string };
  if (!response.ok) throw new ApiError(body.error ?? "Something went wrong. Please try again.");
  return body as T;
}

const postJson = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

/** Searches Indian places by name through the server. */
export async function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  const { places } = await request<{ places: Place[] }>(
    `/api/places?q=${encodeURIComponent(query)}`,
    { signal },
  );
  return places;
}

/** Requests a personalised plan for a place and household. */
export function fetchPlan(place: Place, profile: Profile): Promise<PlanResponse> {
  return request<PlanResponse>("/api/plan", postJson({ place, profile }));
}

/** Sends the chat history (last message from the user) and returns the reply. */
export function sendChat(
  messages: ChatMessage[],
  context: ChatContext | undefined,
  language: Language,
): Promise<{ reply: string; mode: "gemini" | "fallback" }> {
  return request("/api/chat", postJson({ messages, context, language }));
}
