/**
 * Upstream calls: host allowlist, timeout and response validation.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { UpstreamError, fetchJson } from "../../src/server/upstream";

afterEach(() => vi.unstubAllGlobals());

const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("fetchJson", () => {
  const schema = z.object({ ok: z.boolean() });

  it("refuses hosts outside the allow-list and plain HTTP", async () => {
    await expect(fetchJson(new URL("https://evil.example/x"), schema)).rejects.toThrow(
      UpstreamError,
    );
    await expect(fetchJson(new URL("http://api.open-meteo.com/x"), schema)).rejects.toThrow(
      UpstreamError,
    );
  });

  it("maps network errors, bad statuses and bad bodies to UpstreamError", async () => {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValueOnce(new Error("offline")));
    await expect(fetchJson(url, schema)).rejects.toThrow("Could not reach");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(jsonResponse({}, 500)));
    await expect(fetchJson(url, schema)).rejects.toThrow("answered 500");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(jsonResponse({ ok: "yes" })));
    await expect(fetchJson(url, schema)).rejects.toThrow("unexpected");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(jsonResponse({ ok: true })));
    await expect(fetchJson(url, schema)).resolves.toEqual({ ok: true });
  });
});
