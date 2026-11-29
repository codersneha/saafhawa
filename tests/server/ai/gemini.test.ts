/**
 * Gemini client with the SDK mocked: failover to the next model, chat roles mapped to Gemini
 * roles, and an error when every model fails.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const generateContent = vi.fn();
vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = { generateContent };
  },
}));

const { AiUnavailableError, createGeminiClient } = await import("../../../src/server/ai/gemini");

beforeEach(() => generateContent.mockReset());

describe("Gemini client failover", () => {
  it("moves to the next model when one fails or returns nothing", async () => {
    generateContent
      .mockRejectedValueOnce(Object.assign(new Error("429"), { status: 429 }))
      .mockResolvedValueOnce({ text: "  " })
      .mockResolvedValueOnce({ text: '{"ok":true}' });
    const client = createGeminiClient("key", ["a", "b", "c"]);
    const result = await client.generateJson("system", "user", { type: "object" });
    expect(result).toEqual({ text: '{"ok":true}', model: "c" });
    const config = generateContent.mock.calls[2]?.[0].config;
    expect(config.responseMimeType).toBe("application/json");
    expect(config.systemInstruction).toBe("system");
  });

  it("maps chat roles to Gemini roles", async () => {
    generateContent.mockResolvedValueOnce({ text: "Wear an N95." });
    const client = createGeminiClient("key", ["a"]);
    const result = await client.generateText("s", [
      { role: "user", text: "hi" },
      { role: "assistant", text: "hello" },
      { role: "user", text: "mask?" },
    ]);
    expect(result).toEqual({ text: "Wear an N95.", model: "a" });
    const contents = generateContent.mock.calls[0]?.[0].contents;
    expect(contents.map((c: { role: string }) => c.role)).toEqual(["user", "model", "user"]);
  });

  it("throws AiUnavailableError when every model fails", async () => {
    generateContent.mockRejectedValueOnce(new Error("down"));
    const client = createGeminiClient("key", ["a"]);
    const error = await client
      .generateText("s", [{ role: "user", text: "q" }])
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AiUnavailableError);
  });
});
