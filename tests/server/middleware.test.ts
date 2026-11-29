/**
 * Middleware: a request id on every response, a stable error code for every rejection, and rate
 * limits with the same error shape.
 */
import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/server/app";
import { limiter } from "../../src/server/middleware";
import { buildReading } from "../fixtures";

const app = createApp({
  fetchAir: async () => buildReading(),
  searchPlaces: async () => [],
  ai: null,
});

describe("middleware", () => {
  it("gives every response its own request id", async () => {
    const first = await request(app).get("/api/health");
    const second = await request(app).get("/api/health");
    expect(first.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/);
    expect(first.headers["x-request-id"]).not.toBe(second.headers["x-request-id"]);
  });

  it("answers every rejection with a stable error code", async () => {
    const notFound = await request(app).get("/api/nope");
    expect(notFound.body).toEqual({ error: "Not found.", code: "not_found" });

    const crossSite = await request(app)
      .get("/api/places?q=Delhi")
      .set("sec-fetch-site", "cross-site");
    expect(crossSite.status).toBe(403);
    expect(crossSite.body.code).toBe("cross_site");

    const notJson = await request(app)
      .post("/api/plan")
      .set("content-type", "text/plain")
      .send("x");
    expect(notJson.status).toBe(415);
    expect(notJson.body.code).toBe("unsupported_media_type");

    const invalid = await request(app).post("/api/plan").send({ place: {} });
    expect(invalid.status).toBe(400);
    expect(invalid.body.code).toBe("invalid_input");
  });

  it("rate-limits with the same error shape", async () => {
    const small = express();
    small.use(limiter(1));
    small.get("/", (_req, res) => {
      res.json({ ok: true });
    });
    expect((await request(small).get("/")).status).toBe(200);
    const limited = await request(small).get("/");
    expect(limited.status).toBe(429);
    expect(limited.body.code).toBe("rate_limited");
  });
});
