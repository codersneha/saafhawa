/**
 * JSON logger: one line per event with a Cloud Logging severity.
 */
import { describe, expect, it, vi } from "vitest";
import { logger } from "../../src/server/logger";

describe("logger", () => {
  it("writes one JSON line per event with a Cloud Logging severity", () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

    logger.info("started", { port: 8080 });
    logger.warn("fell back");
    logger.error("failed", { status: 500, requestId: null });

    expect(JSON.parse(String(info.mock.calls[0]?.[0]))).toEqual({
      severity: "INFO",
      message: "started",
      port: 8080,
    });
    expect(JSON.parse(String(warn.mock.calls[0]?.[0]))).toEqual({
      severity: "WARNING",
      message: "fell back",
    });
    expect(JSON.parse(String(error.mock.calls[0]?.[0]))).toMatchObject({
      severity: "ERROR",
      status: 500,
    });
  });
});
