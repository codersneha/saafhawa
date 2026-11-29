// @vitest-environment jsdom
/**
 * Household form: every control updates the profile it is bound to.
 */
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProfileForm } from "../../../src/client/components/ProfileForm";
import { DEFAULT_PROFILE } from "../../../src/client/lib/storage";
import type { Profile } from "../../../src/shared/types";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

function FormHarness({ onChange }: { onChange: (profile: Profile) => void }) {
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
