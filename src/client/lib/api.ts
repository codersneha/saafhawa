/**
 * Browser client for the server API. Every reply is checked with a type guard before use, and
 * errors carry the server's error code.
 */
import { isRecord } from "../../shared/records";
import { isPlace, isPlanResponse } from "./guards";
import {
  ERROR_CODES,
  type ChatMessage,
  type ErrorCode,
  type Language,
  type Place,
  type PlanResponse,
  type Profile,
} from "../../shared/types";

/** Validated reading sent with chat questions so answers fit what the user sees. */
export interface ChatContext {
  placeName: string;
  cpcbAqi: number;
  category: PlanResponse["facts"]["air"]["cpcb"]["category"];
  pm25: number;
}

/** Reply to a chat question and whether Gemini or the fallback wrote it. */
export interface ChatReply {
  reply: string;
  mode: "gemini" | "fallback";
}

/** Error carrying a message that is safe to show to the user and the server's error code. */
class ApiError extends Error {
  constructor(
    message: string,
    readonly code: ErrorCode | null = null,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const errorCodeOf = (value: unknown): ErrorCode | null =>
  ERROR_CODES.find((code) => code === value) ?? null;

const GENERIC_ERROR = "Something went wrong. Please try again.";
const OFFLINE_ERROR = "You seem to be offline. Check your connection and try again.";
const BAD_REPLY_ERROR = "The server sent an unexpected reply. Please try again.";

/** User-facing message for any thrown value. */
export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : GENERIC_ERROR;
}

/** Narrows an unknown response body to T, or returns null when its shape is wrong. */
type Parser<T> = (body: unknown) => T | null;

const parsePlaces: Parser<Place[]> = (body) => {
  const places = isRecord(body) ? body.places : null;
  return Array.isArray(places) && places.every(isPlace) ? places : null;
};

const parsePlan: Parser<PlanResponse> = (body) => (isPlanResponse(body) ? body : null);

const parseChat: Parser<ChatReply> = (body) =>
  isRecord(body) &&
  typeof body.reply === "string" &&
  (body.mode === "gemini" || body.mode === "fallback")
    ? { reply: body.reply, mode: body.mode }
    : null;

async function request<T>(url: string, init: RequestInit, parse: Parser<T>): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new ApiError(OFFLINE_ERROR);
  }
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = isRecord(body) && typeof body.error === "string" ? body.error : GENERIC_ERROR;
    throw new ApiError(message, isRecord(body) ? errorCodeOf(body.code) : null);
  }
  const parsed = parse(body);
  if (parsed === null) throw new ApiError(BAD_REPLY_ERROR);
  return parsed;
}

const postJson = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

/** Searches Indian places by name through the server. */
export function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  const init: RequestInit = signal ? { signal } : {};
  return request(`/api/places?q=${encodeURIComponent(query)}`, init, parsePlaces);
}

/** Requests a personalised plan for a place and household. */
export function fetchPlan(place: Place, profile: Profile): Promise<PlanResponse> {
  return request("/api/plan", postJson({ place, profile }), parsePlan);
}

/** Sends the chat history (last message from the user) and returns the reply. */
export function sendChat(
  messages: ChatMessage[],
  context: ChatContext | undefined,
  language: Language,
): Promise<ChatReply> {
  return request("/api/chat", postJson({ messages, context, language }), parseChat);
}
