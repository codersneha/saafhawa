// @vitest-environment jsdom
/**
 * End-to-end behaviour of the app in jsdom: form, plan request, results, errors and an axe
 * accessibility scan.
 */
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../../src/client/App";
import { ForecastChart } from "../../src/client/components/ForecastChart";
import { fallbackNarrative } from "../../src/server/ai/fallback";
import { buildFacts } from "../../src/shared/plan";
import type { Language, PlanResponse } from "../../src/shared/types";
import { DELHI, FAMILY, buildReading } from "../fixtures";

function planResponse(language: Language = "en"): PlanResponse {
  const facts = buildFacts(DELHI, buildReading(), FAMILY);
  return {
    facts,
    narrative: fallbackNarrative(facts, FAMILY),
    hourly: buildReading()
      .hourly.slice(24)
      .map((p) => ({ time: p.time, pm25: p.pm25 })),
    ai: { mode: language === "hi" ? "gemini" : "fallback", model: null, language },
  };
}

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

function mockApi(plan: PlanResponse = planResponse()) {
  const fetchMock = vi.fn(async (url: string, _init?: RequestInit) => {
    if (url.startsWith("/api/places")) return json({ places: [DELHI] });
    if (url === "/api/plan") return json(plan);
    if (url === "/api/chat") return json({ reply: "Wear an N95 outside.", mode: "fallback" });
    return json({ error: "Not found." }, 404);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

async function expectNoAxeViolations(): Promise<void> {
  const result = await axe.run(document.body, { rules: { "color-contrast": { enabled: false } } });
  expect(result.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

async function choosePlace(user: ReturnType<typeof userEvent.setup>): Promise<void> {
  await user.type(screen.getByRole("combobox", { name: /city, town or locality/i }), "Delhi");
  const option = await screen.findByRole("option", { name: /New Delhi/ });
  await user.click(option);
}

beforeEach(() => window.localStorage.clear());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("App", () => {
  it("renders an accessible form with a skip link and landmarks", async () => {
    mockApi();
    render(<App />);
    expect(screen.getByRole("link", { name: /skip to main content/i })).toHaveAttribute(
      "href",
      "#main",
    );
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: /who lives at home/i })).toBeInTheDocument();
    await expectNoAxeViolations();
  });

  it("asks for a place before planning", async () => {
    mockApi();
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: /get my plan/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/choose a city/i);
  });

  it("builds a plan with all three pillars and passes an accessibility audit", async () => {
    const fetchMock = mockApi();
    const user = userEvent.setup();
    render(<App />);
    await choosePlace(user);
    await user.click(screen.getByRole("button", { name: /get my plan/i }));

    expect(await screen.findByRole("heading", { name: /air in new delhi/i })).toBeInTheDocument();
    for (const name of [
      /low-emission daily routine/i,
      /indoor air quality hacks/i,
      /sustainable alternatives/i,
    ]) {
      expect(screen.getByRole("heading", { name })).toBeInTheDocument();
    }
    expect(screen.getAllByText(/your impact:/i).length).toBeGreaterThan(3);
    expect(screen.getByText(/built-in guidance/i)).toBeInTheDocument();
    const [, init] = fetchMock.mock.calls.find(([url]) => url === "/api/plan")!;
    expect(JSON.parse(init?.body as string).place.name).toBe("New Delhi");
    await screen.findByRole("heading", { name: /ask saafhawa/i });
    await expectNoAxeViolations();
  });

  it("shows the maths, myth checks and a done-today tracker", async () => {
    mockApi();
    const user = userEvent.setup();
    render(<App />);
    await choosePlace(user);
    await user.click(screen.getByRole("button", { name: /get my plan/i }));
    await screen.findByRole("heading", { name: /air in new delhi/i });

    expect(screen.getAllByText(/how this is worked out/i).length).toBeGreaterThan(3);
    expect(screen.getByText(/cigarettes/i)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /smog myths/i })).toBeInTheDocument();

    const progress = screen.getByRole("region", { name: /today's progress/i });
    expect(within(progress).getByRole("status")).toHaveTextContent(/^0 of \d+ actions done$/);
    const [first, second] = screen.getAllByRole("checkbox", { name: /i did this today/i });
    await user.click(first!);
    await user.click(second!);
    expect(within(progress).getByRole("status")).toHaveTextContent(/2 of \d+ actions done/);
    expect(within(progress).getByRole("status")).toHaveTextContent(/1-day streak/);
    expect(window.localStorage.getItem("saafhawa:done:v1")).toContain("shift-outdoor");
    await expectNoAxeViolations();
  });

  it("supports keyboard selection in the city search", async () => {
    mockApi();
    const user = userEvent.setup();
    render(<App />);
    const input = screen.getByRole("combobox", { name: /city, town or locality/i });
    await user.type(input, "Delhi");
    await screen.findByRole("listbox");
    await user.keyboard("{ArrowDown}{Enter}");
    expect(input).toHaveValue("New Delhi");
    expect(input).toHaveAttribute("aria-expanded", "false");
  });

  it("marks Hindi AI text with lang=hi", async () => {
    mockApi(planResponse("hi"));
    const user = userEvent.setup();
    render(<App />);
    await choosePlace(user);
    await user.click(screen.getByRole("button", { name: /get my plan/i }));
    const notice = await screen.findByText(/air alert for new delhi/i);
    expect(notice).toHaveAttribute("lang", "hi");
  });

  it("shows server errors in an alert", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        url.startsWith("/api/places")
          ? json({ places: [DELHI] })
          : json({ error: "Service down" }, 502),
      ),
    );
    const user = userEvent.setup();
    render(<App />);
    await choosePlace(user);
    await user.click(screen.getByRole("button", { name: /get my plan/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Service down");
  });

  it("remembers the household in this browser", async () => {
    mockApi();
    const user = userEvent.setup();
    render(<App />);
    const children = screen.getByRole("spinbutton", { name: /children/i });
    await user.clear(children);
    await user.type(children, "3");
    expect(JSON.parse(window.localStorage.getItem("saafhawa:v1")!).profile.children).toBe(3);
  });

  it("answers follow-up questions in the chat", async () => {
    mockApi();
    const user = userEvent.setup();
    render(<App />);
    await choosePlace(user);
    await user.click(screen.getByRole("button", { name: /get my plan/i }));
    const chat = await screen.findByRole("region", { name: /ask saafhawa/i });
    await user.type(within(chat).getByRole("textbox", { name: /your question/i }), "Which mask?");
    await user.click(within(chat).getByRole("button", { name: "Send" }));
    expect(await within(chat).findByText("Wear an N95 outside.")).toBeInTheDocument();
  });
});

describe("ForecastChart", () => {
  it("offers the forecast as a table for screen readers", () => {
    const hourly = [
      { time: "2026-11-28T09:00", pm25: 200 },
      { time: "2026-11-28T14:00", pm25: 80 },
      { time: "2026-11-28T15:00", pm25: null },
    ];
    render(
      <ForecastChart hourly={hourly} bestTime="2026-11-28T14:00" worstTime="2026-11-28T09:00" />,
    );
    expect(screen.getByRole("img")).toHaveAccessibleName(/cleanest: 2 PM/i);
    expect(screen.getAllByRole("row")).toHaveLength(3);
  });

  it("renders nothing without data", () => {
    const { container } = render(<ForecastChart hourly={[]} bestTime="" worstTime="" />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("offline", () => {
  it("explains network failures", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url.startsWith("/api/places")) return json({ places: [DELHI] });
        throw new TypeError("Failed to fetch");
      }),
    );
    const user = userEvent.setup();
    render(<App />);
    await choosePlace(user);
    await user.click(screen.getByRole("button", { name: /get my plan/i }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/offline/i));
  });
});
