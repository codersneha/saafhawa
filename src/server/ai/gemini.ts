import { GoogleGenAI } from "@google/genai";
import type { ChatMessage } from "../../shared/types.js";
import { errorName } from "../errors.js";
import { LIMITS } from "../limits.js";
import { logger } from "../logger.js";

/** What the rest of the server needs from a language model. Injectable for tests. */
export interface AiClient {
  generateJson(system: string, user: string, schema: object): Promise<AiResult>;
  generateText(system: string, messages: ChatMessage[]): Promise<AiResult>;
}

/** Text produced by a model and the id of the model that produced it. */
interface AiResult {
  text: string;
  model: string;
}

const { modelTimeoutMs, totalBudgetMs, minAttemptMs, maxOutputTokens, temperature } = LIMITS.gemini;

/** Raised when every configured model failed or returned nothing usable. */
export class AiUnavailableError extends Error {
  constructor(message = "No Gemini model produced a usable answer") {
    super(message);
    this.name = "AiUnavailableError";
  }
}

/**
 * Creates a Gemini client that tries each configured model in order and moves on when one
 * is rate-limited, overloaded, retired, slow or returns an empty answer.
 * @param apiKey - Gemini API key (server-side only).
 * @param models - Model ids, most preferred first.
 */
export function createGeminiClient(apiKey: string, models: string[]): AiClient {
  const genai = new GoogleGenAI({ apiKey });

  async function run(
    contents: { role: "user" | "model"; parts: { text: string }[] }[],
    system: string,
    schema?: object,
  ): Promise<AiResult> {
    const deadline = Date.now() + totalBudgetMs;
    for (const model of models) {
      const remaining = deadline - Date.now();
      if (remaining < minAttemptMs) break;
      try {
        const response = await genai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction: system,
            temperature,
            maxOutputTokens,
            abortSignal: AbortSignal.timeout(Math.min(modelTimeoutMs, remaining)),
            ...(schema ? { responseMimeType: "application/json", responseJsonSchema: schema } : {}),
          },
        });
        const text = response.text?.trim();
        if (text) return { text, model };
      } catch (error) {
        logger.warn("Gemini model failed", { model, error: errorName(error) });
      }
    }
    throw new AiUnavailableError();
  }

  return {
    generateJson: (system, user, schema) =>
      run([{ role: "user", parts: [{ text: user }] }], system, schema),
    generateText: (system, messages) =>
      run(
        messages.map((m) => ({
          role: m.role === "user" ? "user" : "model",
          parts: [{ text: m.text }],
        })),
        system,
      ),
  };
}
