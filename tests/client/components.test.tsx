// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CommunityNotice } from "../../src/client/components/CommunityNotice";
import { LocationPicker } from "../../src/client/components/LocationPicker";
import { ProfileForm } from "../../src/client/components/ProfileForm";
import { DEFAULT_PROFILE, loadSaved, save } from "../../src/client/lib/storage";
import { formatObserved, formatWhen } from "../../src/client/lib/time";
import type { Place, Profile } from "../../src/shared/types";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

function FormHarness({ onChange }: { onChange(profile: Profile): void }) {
  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  return (
    <ProfileForm
      profile={profile}
      onChange={(next) => {
        setProfile(next);
        onChange(next);
      }}
    />
  );
}

describe("ProfileForm", () => {
  it("updates every kind of field and shows dependent questions only when relevant", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<FormHarness onChange={onChange} />);
    const last = (): Profile => onChange.mock.calls.at(-1)![0] as Profile;

    await user.click(screen.getByRole("checkbox", { name: /asthma/i }));
    expect(last().conditions).toEqual(["asthma"]);
    await user.click(screen.getByRole("checkbox", { name: /asthma/i }));
    expect(last().conditions).toEqual([]);

    await user.selectOptions(screen.getByRole("combobox", { name: /main way of travel/i }), "none");
    expect(screen.queryByRole("spinbutton", { name: /one-way distance/i })).not.toBeInTheDocument();

    await user.selectOptions(
      screen.getByRole("combobox", { name: /main outdoor activity/i }),
      "none",
    );
    expect(screen.queryByRole("combobox", { name: /usual time/i })).not.toBeInTheDocument();

    await user.selectOptions(screen.getByRole("combobox", { name: /cooking fuel/i }), "biomass");
    await user.selectOptions(
      screen.getByRole("combobox", { name: /winter heating/i }),
      "coal_wood",
    );
    await user.selectOptions(screen.getByRole("combobox", { name: /bedroom size/i }), "large");
    expect(last()).toMatchObject({
      cookingFuel: "biomass",
      heating: "coal_wood",
      roomSize: "large",
    });

    await user.click(screen.getByRole("checkbox", { name: /air purifier/i }));
    const cadr = screen.getByRole("spinbutton", { name: /cadr/i });
    await user.clear(cadr);
    await user.type(cadr, "300");
    expect(last()).toMatchObject({ hasPurifier: true, purifierCadr: 300 });

    await user.click(screen.getByRole("radio", { name: /hindi/i }));
    expect(last().language).toBe("hi");
  });

  it("clamps numbers to their limits", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<FormHarness onChange={onChange} />);
    const adults = screen.getByRole("spinbutton", { name: /adults/i });
    await user.clear(adults);
    await user.type(adults, "99");
    expect((onChange.mock.calls.at(-1)![0] as Profile).adults).toBe(12);
  });
});

describe("LocationPicker", () => {
  it("uses the device location, rounded to about 1 km", async () => {
    const onChange = vi.fn();
    vi.stubGlobal("navigator", {
      ...navigator,
      geolocation: {
        getCurrentPosition: (ok: PositionCallback) =>
          ok({ coords: { latitude: 28.613939, longitude: 77.209023 } } as GeolocationPosition),
      },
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
    vi.stubGlobal("navigator", {
      ...navigator,
      geolocation: { getCurrentPosition: (_ok: PositionCallback, fail: () => void) => fail() },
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

describe("CommunityNotice", () => {
  it("copies the message and links to WhatsApp", async () => {
    const writeText = vi.fn(async () => undefined);
    const user = userEvent.setup();
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<CommunityNotice text="Air alert" lang="en" />);
    await user.click(screen.getByRole("button", { name: /copy message/i }));
    expect(writeText).toHaveBeenCalledWith("Air alert");
    expect(screen.getByRole("status")).toHaveTextContent(/copied/i);
    expect(screen.getByRole("link", { name: /whatsapp/i })).toHaveAttribute(
      "href",
      "https://wa.me/?text=Air%20alert",
    );
  });
});

describe("storage and time helpers", () => {
  it("round-trips the profile and survives corrupt storage", () => {
    save({ profile: { ...DEFAULT_PROFILE, children: 4 }, place: null });
    expect(loadSaved().profile.children).toBe(4);
    window.localStorage.setItem("saafhawa:v1", "{not json");
    expect(loadSaved().profile).toEqual(DEFAULT_PROFILE);
  });

  it("formats times for people", () => {
    expect(formatWhen("2026-11-29T14:00", "2026-11-28T09:30")).toBe("2 PM tomorrow");
    expect(formatWhen("2026-11-28T14:00", "2026-11-28T09:30")).toBe("2 PM");
    expect(formatObserved("2026-11-28T14:30")).toBe("28 Nov, 2:30 PM");
  });
});
