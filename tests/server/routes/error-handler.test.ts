/**
 * Error mapping: each error type gets the right status and code.
 */
import { describe, expect, it } from "vitest";
import { UpstreamError } from "../../../src/server/upstream";

describe("error mapping", () => {
  it("maps known errors and leaves unknown ones to the generic handler", async () => {
    const { toHttpError } = await import("../../../src/server/routes/error-handler");
    expect(toHttpError(new UpstreamError("x"))?.status).toBe(502);
    expect(toHttpError({ type: "entity.too.large" })?.status).toBe(413);
    expect(toHttpError(new Error("boom"))).toBeNull();
    expect(toHttpError(null)).toBeNull();
  });
});
