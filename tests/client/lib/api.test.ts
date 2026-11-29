/**
 * Browser API client: replies are parsed, replies with the wrong shape are rejected, and the
 * server's message (or a generic one) is shown.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchPlan, messageOf, searchPlaces, sendChat } from "../../../src/client/lib/api";
import { DELHI, FAMILY } from "../../fixtures";

const reply = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

afterEach(() => vi.unstubAllGlobals());

describe("API client", () => {
  it("returns parsed replies", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => reply({ places: [DELHI] })),
    );
    expect(await searchPlaces("Delhi")).toEqual([DELHI]);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => reply({ reply: "Hi", mode: "fallback", model: null })),
    );
    expect(await sendChat([{ role: "user", text: "Hi" }], undefined, "en")).toEqual({
      reply: "Hi",
      mode: "fallback",
    });
  });

  it("rejects replies with the wrong shape", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => reply({ facts: null })),
    );
    await expect(fetchPlan(DELHI, FAMILY)).rejects.toThrow(/unexpected reply/i);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => reply({ reply: 3 })),
    );
    await expect(sendChat([{ role: "user", text: "Hi" }], undefined, "en")).rejects.toThrow(
      /unexpected reply/i,
    );
  });

  it("shows the server's message, or a generic one", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => reply({ error: "Too many requests.", code: "rate_limited" }, 429)),
    );
    await expect(fetchPlan(DELHI, FAMILY)).rejects.toMatchObject({
      message: "Too many requests.",
      code: "rate_limited",
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("<html>", { status: 500 })),
    );
    await expect(fetchPlan(DELHI, FAMILY)).rejects.toThrow(/something went wrong/i);
    expect(messageOf("boom")).toMatch(/something went wrong/i);
  });
});
