// @vitest-environment jsdom
/**
 * Location picker: device location rounded to about 1 km, denied permission and no match.
 */
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LocationPicker } from "../../../src/client/components/LocationPicker";
import type { Place } from "../../../src/shared/types";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

function stubGeolocation(getCurrentPosition: Geolocation["getCurrentPosition"]): void {
  Object.defineProperty(navigator, "geolocation", {
    value: { getCurrentPosition },
    configurable: true,
  });
}

describe("LocationPicker", () => {
  it("uses the device location, rounded to about 1 km", async () => {
    const onChange = vi.fn();
    stubGeolocation((ok) => {
      ok({ coords: { latitude: 28.613939, longitude: 77.209023 } } as GeolocationPosition);
    });
    const user = userEvent.setup();
    render(<LocationPicker place={null} onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: /use my location/i }));
    expect(onChange).toHaveBeenCalledWith<[Place]>({
      name: "Your area",
      region: "28.61, 77.21",
      latitude: 28.61,
      longitude: 77.21,
    });
  });

  it("explains when location permission is denied", async () => {
    stubGeolocation((_ok, fail) => {
      fail?.({ code: 1 } as GeolocationPositionError);
    });
    const user = userEvent.setup();
    render(<LocationPicker place={null} onChange={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: /use my location/i }));
    expect(screen.getByRole("status")).toHaveTextContent(/permission was denied/i);
  });

  it("reports when no place matches", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ places: [] }))),
    );
    const user = userEvent.setup();
    render(<LocationPicker place={null} onChange={vi.fn()} />);
    await user.type(screen.getByRole("combobox"), "Zzzz");
    expect(await screen.findByText(/no indian place found/i)).toBeInTheDocument();
  });
});
