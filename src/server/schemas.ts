import { z } from "zod";
import {
  COMMUTE_MODES,
  COOKING_FUELS,
  CPCB_CATEGORIES,
  DAY_SLOTS,
  HEALTH_CONDITIONS,
  HEATING_TYPES,
  LANGUAGES,
  OUTDOOR_HABITS,
  ROOM_SIZES,
} from "../shared/types.js";

/** Every limit in one place. */
export const LIMITS = {
  placeText: 80,
  query: { min: 2, max: 60 },
  people: 12,
  km: 200,
  minutes: 240,
  cadr: 2000,
  chatMessage: 500,
  chatHistory: 8,
} as const;

/** Approximate bounding box of India, so the app never plans for a place outside it. */
const INDIA = { latMin: 6, latMax: 37.5, lonMin: 68, lonMax: 97.5 };

/** Letters (any script), digits, spaces and light punctuation only: no markup, no braces. */
const safeText = z
  .string()
  .trim()
  .max(LIMITS.placeText)
  .regex(/^[\p{L}\p{M}\p{N} .,'()&/-]*$/u, "Contains unsupported characters");

/** A place chosen in the client; coordinates must fall inside India. */
export const placeSchema = z.object({
  name: safeText.min(1),
  region: safeText,
  latitude: z.number().min(INDIA.latMin).max(INDIA.latMax),
  longitude: z.number().min(INDIA.lonMin).max(INDIA.lonMax),
});

const count = z.number().int().min(0).max(LIMITS.people);

/** Household profile; unknown keys are rejected and at least one person is required. */
export const profileSchema = z
  .object({
    adults: count,
    children: count,
    seniors: count,
    conditions: z.array(z.enum(HEALTH_CONDITIONS)).max(HEALTH_CONDITIONS.length),
    commuteMode: z.enum(COMMUTE_MODES),
    commuteKm: z.number().min(0).max(LIMITS.km),
    commuteMinutes: z.number().int().min(0).max(LIMITS.minutes),
    outdoorHabit: z.enum(OUTDOOR_HABITS),
    outdoorMinutes: z.number().int().min(0).max(LIMITS.minutes),
    preferredSlot: z.enum(DAY_SLOTS),
    cookingFuel: z.enum(COOKING_FUELS),
    heating: z.enum(HEATING_TYPES),
    hasPurifier: z.boolean(),
    purifierCadr: z.number().int().min(0).max(LIMITS.cadr),
    roomSize: z.enum(ROOM_SIZES),
    language: z.enum(LANGUAGES),
  })
  .strict()
  .refine((p) => p.adults + p.children + p.seniors > 0, "Add at least one household member");

/** Body of `POST /api/plan`. */
export const planRequestSchema = z.object({ place: placeSchema, profile: profileSchema }).strict();

/** Query of `GET /api/places`. */
export const placesQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .min(LIMITS.query.min)
    .max(LIMITS.query.max)
    .regex(/^[\p{L}\p{M}\p{N} .,'-]+$/u),
});

/** Body of `POST /api/chat`; the last message must come from the user. */
export const chatRequestSchema = z
  .object({
    messages: z
      .array(
        z.object({
          role: z.enum(["user", "assistant"]),
          text: z.string().trim().min(1).max(LIMITS.chatMessage),
        }),
      )
      .min(1)
      .max(LIMITS.chatHistory),
    context: z
      .object({
        placeName: safeText.min(1),
        cpcbAqi: z.number().int().min(0).max(500),
        category: z.enum(CPCB_CATEGORIES),
        pm25: z.number().min(0).max(2000),
      })
      .strict()
      .optional(),
    language: z.enum(LANGUAGES).default("en"),
  })
  .strict()
  .refine(
    (body) => body.messages.at(-1)?.role === "user",
    "The last message must be from the user",
  );

export type PlanRequest = z.infer<typeof planRequestSchema>;
export type ChatRequest = z.infer<typeof chatRequestSchema>;
export type ChatContext = NonNullable<ChatRequest["context"]>;
