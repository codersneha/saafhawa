/**
 * Safe error descriptions for logs.
 */
import { describe, expect, it } from "vitest";

describe("errorName", () => {
  it("adds the HTTP status when present and never the message", async () => {
    const { errorName } = await import("../../src/server/errors");
    const apiError = Object.assign(new Error("secret text"), { name: "ApiError", status: 402 });
    expect(errorName(apiError)).toBe("ApiError (HTTP 402)");
    expect(errorName(new TypeError("x"))).toBe("TypeError");
    expect(errorName("oops")).toBe("string");
  });
});
