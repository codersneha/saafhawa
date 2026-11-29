/**
 * Config loading: the API key and validated model list, and safe defaults when unset.
 */
import { describe, expect, it } from "vitest";
import { loadConfig } from "../../src/server/config";

describe("config", () => {
  it("reads the key and validated model list", () => {
    const c = loadConfig({
      GEMINI_API_KEY: " k ",
      GEMINI_MODELS: "gemini-x, bad model!",
      PORT: "9000",
    });
    expect(c).toMatchObject({ geminiApiKey: "k", geminiModels: ["gemini-x"], port: 9000 });
  });

  it("falls back to safe defaults", () => {
    const c = loadConfig({});
    expect(c.geminiApiKey).toBeNull();
    expect(c.port).toBe(8080);
    expect(c.geminiModels.length).toBeGreaterThan(0);
  });
});
