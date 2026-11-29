/**
 * HTTP API through supertest: routes, validation, error shapes, headers and static serving.
 */
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AiClient } from "../../src/server/ai/gemini";
import { narrativeCache } from "../../src/server/ai/narrative";
import { createApp } from "../../src/server/app";
import type { AppDeps } from "../../src/server/routes/handlers";
import { UpstreamError } from "../../src/server/upstream";
import { DELHI, FAMILY, buildHourly, buildReading } from "../fixtures";

function deps(overrides: Partial<AppDeps> = {}): AppDeps {
  return {
    fetchAir: vi.fn(async () => buildReading()),
    searchPlaces: vi.fn(async () => [DELHI]),
    ai: null,
    ...overrides,
  };
}

const planBody = { place: DELHI, profile: FAMILY };

function fakeAi(json: object): AiClient {
  return {
    generateJson: vi.fn(async () => ({ text: JSON.stringify(json), model: "gemini-test" })),
    generateText: vi.fn(async () => ({ text: "Use an **N95**.", model: "gemini-test" })),
  };
}

beforeEach(() => narrativeCache.clear());

describe("security basics", () => {
  it("sets security headers and hides the framework", async () => {
    const res = await request(createApp(deps())).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.headers["content-security-policy"]).toContain("default-src 'self'");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-powered-by"]).toBeUndefined();
    expect(res.body).toEqual({ ok: true, ai: "fallback" });
  });

  it("rejects cross-site API calls", async () => {
    const res = await request(createApp(deps()))
      .post("/api/plan")
      .set("sec-fetch-site", "cross-site")
      .send(planBody);
    expect(res.status).toBe(403);
  });

  it("requires JSON, caps body size and rejects malformed JSON", async () => {
    const app = createApp(deps());
    expect((await request(app).post("/api/plan").type("text").send("hi")).status).toBe(415);
    const huge = { ...planBody, padding: "x".repeat(20_000) };
    expect((await request(app).post("/api/plan").send(huge)).status).toBe(413);
    const bad = await request(app).post("/api/plan").type("json").send("{bad");
    expect(bad.status).toBe(400);
  });

  it("returns 404 JSON for unknown API routes", async () => {
    const res = await request(createApp(deps())).get("/api/nope");
    expect(res.status).toBe(404);
    expect(res.body.error).toBe("Not found.");
  });
});

describe("GET /api/places", () => {
  it("validates the query", async () => {
    const app = createApp(deps());
    expect((await request(app).get("/api/places?q=a")).status).toBe(400);
    expect((await request(app).get("/api/places?q=<script>")).status).toBe(400);
  });

  it("returns places and caches repeated searches", async () => {
    const d = deps();
    const app = createApp(d);
    await request(app).get("/api/places?q=Delhi");
    const res = await request(app).get("/api/places?q=delhi");
    expect(res.body.places).toEqual([DELHI]);
    expect(d.searchPlaces).toHaveBeenCalledTimes(1);
  });
});

describe("POST /api/plan", () => {
  it("returns live facts with a labelled fallback narrative when Gemini is off", async () => {
    const res = await request(createApp(deps())).post("/api/plan").send(planBody);
    expect(res.status).toBe(200);
    expect(res.body.ai).toEqual({ mode: "fallback", model: null, language: "en" });
    expect(res.body.facts.air.cpcb.category).toBeDefined();
    expect(res.body.narrative.briefing).toContain("CPCB AQI");
    expect(res.body.hourly.length).toBeGreaterThan(0);
  });

  it("rejects places outside India, unknown fields and empty households", async () => {
    const app = createApp(deps());
    const london = { ...planBody, place: { ...DELHI, latitude: 51.5, longitude: -0.1 } };
    expect((await request(app).post("/api/plan").send(london)).status).toBe(400);
    const extra = { ...planBody, profile: { ...FAMILY, admin: true } };
    expect((await request(app).post("/api/plan").send(extra)).status).toBe(400);
    const empty = { ...planBody, profile: { ...FAMILY, adults: 0, children: 0, seniors: 0 } };
    expect((await request(app).post("/api/plan").send(empty)).status).toBe(400);
  });

  it("maps upstream failures to 502 and missing data to 503", async () => {
    const down = deps({ fetchAir: vi.fn(async () => Promise.reject(new UpstreamError("down"))) });
    expect((await request(createApp(down)).post("/api/plan").send(planBody)).status).toBe(502);
    const blank = deps({ fetchAir: vi.fn(async () => buildReading(buildHourly(() => null))) });
    expect((await request(createApp(blank)).post("/api/plan").send(planBody)).status).toBe(503);
  });

  it("hides unexpected errors behind a generic 500", async () => {
    const broken = deps({
      fetchAir: vi.fn(async () => Promise.reject(new Error("secret detail"))),
    });
    const res = await request(createApp(broken)).post("/api/plan").send(planBody);
    expect(res.status).toBe(500);
    expect(JSON.stringify(res.body)).not.toContain("secret detail");
  });

  it("uses grounded Gemini text and replaces fields with invented numbers", async () => {
    const ai = fakeAi({
      briefing: "Smog is heavy today, so keep the children indoors.",
      morning: "Stay in this morning.",
      afternoon: "PM2.5 will drop by 93% this afternoon.",
      evening: "Shut the windows in the evening.",
      communityNotice: "Neighbours, please do not burn leaves today.",
      why: [{ id: "n95", text: "Your children play outside, so an N95 matters." }],
    });
    const res = await request(createApp(deps({ ai })))
      .post("/api/plan")
      .send(planBody);
    expect(res.body.ai).toEqual({ mode: "gemini", model: "gemini-test", language: "en" });
    expect(res.body.narrative.briefing).toBe("Smog is heavy today, so keep the children indoors.");
    expect(res.body.narrative.dayPlan.afternoon).not.toContain("93%");
    expect(res.body.narrative.why.n95).toContain("Your children");
  });

  it("replaces only an over-long or missing field and keeps the rest", async () => {
    const ai = fakeAi({
      briefing: "Keep the children indoors today.",
      morning: "x".repeat(2000),
      evening: "Shut the windows in the evening.",
      communityNotice: "Neighbours, please do not burn leaves today.",
      why: [],
    });
    const res = await request(createApp(deps({ ai })))
      .post("/api/plan")
      .send({ ...planBody, profile: { ...FAMILY, adults: 3 } });
    expect(res.body.ai.mode).toBe("gemini");
    expect(res.body.narrative.briefing).toBe("Keep the children indoors today.");
    expect(res.body.narrative.dayPlan.morning).toContain("PM2.5 around");
    expect(res.body.narrative.dayPlan.afternoon).toContain("PM2.5 around");
  });

  it("falls back when Gemini returns invalid JSON", async () => {
    const ai: AiClient = {
      generateJson: vi.fn(async () => ({ text: "not json", model: "m" })),
      generateText: vi.fn(),
    };
    const res = await request(createApp(deps({ ai })))
      .post("/api/plan")
      .send(planBody);
    expect(res.body.ai.mode).toBe("fallback");
  });
});

describe("POST /api/chat", () => {
  const ask = (text: string) => ({ messages: [{ role: "user", text }] });

  it("answers from built-in guidance without Gemini", async () => {
    const res = await request(createApp(deps())).post("/api/chat").send(ask("Which mask works?"));
    expect(res.body.mode).toBe("fallback");
    expect(res.body.reply).toContain("N95");
  });

  it("uses Gemini with the screen context and strips markdown", async () => {
    const ai = fakeAi({});
    const body = {
      ...ask("Is it safe?"),
      context: { placeName: "Delhi", cpcbAqi: 320, category: "Very Poor", pm25: 170 },
    };
    const res = await request(createApp(deps({ ai })))
      .post("/api/chat")
      .send(body);
    expect(res.body).toEqual({ reply: "Use an N95.", mode: "gemini", model: "gemini-test" });
    const [system] = vi.mocked(ai.generateText).mock.calls[0]!;
    expect(system).toContain('"cpcbAqi":320');
  });

  it("falls back when Gemini fails and rejects a trailing assistant message", async () => {
    const ai = fakeAi({});
    vi.mocked(ai.generateText).mockRejectedValueOnce(new Error("quota"));
    const app = createApp(deps({ ai }));
    expect((await request(app).post("/api/chat").send(ask("plants?"))).body.mode).toBe("fallback");
    const wrong = { messages: [{ role: "assistant", text: "hi" }] };
    expect((await request(app).post("/api/chat").send(wrong)).status).toBe(400);
  });
});

describe("static client", () => {
  it("serves the built page and falls back to it for client routes", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "saafhawa-"));
    writeFileSync(path.join(dir, "index.html"), "<!doctype html><title>SaafHawa</title>");
    const app = createApp(deps(), dir);
    expect((await request(app).get("/")).text).toContain("SaafHawa");
    expect((await request(app).get("/some/page")).text).toContain("SaafHawa");
  });
});
