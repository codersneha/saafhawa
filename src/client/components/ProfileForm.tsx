import type { HealthCondition, Profile } from "../../shared/types";
import { COMMUTE_LABELS, FUEL_LABELS, HABIT_LABELS, HEATING_LABELS } from "../lib/labels";
import { CheckField, NumberField, SelectField } from "./fields";

interface Props {
  profile: Profile;
  onChange(profile: Profile): void;
}

const CONDITION_LABELS: Record<HealthCondition, string> = {
  asthma: "Asthma or lung condition",
  heart: "Heart condition",
  pregnant: "Pregnancy",
};

/** Household and lifestyle questions, grouped into labelled fieldsets. */
export function ProfileForm({ profile, onChange }: Props) {
  const set = <K extends keyof Profile>(key: K, value: Profile[K]): void =>
    onChange({ ...profile, [key]: value });
  const toggleCondition = (condition: HealthCondition, on: boolean): void =>
    set(
      "conditions",
      on ? [...profile.conditions, condition] : profile.conditions.filter((c) => c !== condition),
    );

  return (
    <>
      <fieldset>
        <legend>Who lives at home</legend>
        <div className="grid-3">
          <NumberField
            label="Adults"
            value={profile.adults}
            min={0}
            max={12}
            onChange={(v) => set("adults", v)}
          />
          <NumberField
            label="Children"
            value={profile.children}
            min={0}
            max={12}
            onChange={(v) => set("children", v)}
          />
          <NumberField
            label="Over 65"
            value={profile.seniors}
            min={0}
            max={12}
            onChange={(v) => set("seniors", v)}
          />
        </div>
        {(Object.keys(CONDITION_LABELS) as HealthCondition[]).map((c) => (
          <CheckField
            key={c}
            label={CONDITION_LABELS[c]}
            checked={profile.conditions.includes(c)}
            onChange={(on) => toggleCondition(c, on)}
          />
        ))}
      </fieldset>

      <fieldset>
        <legend>Daily commute</legend>
        <SelectField
          label="Main way of travel"
          value={profile.commuteMode}
          options={COMMUTE_LABELS}
          onChange={(v) => set("commuteMode", v)}
        />
        {profile.commuteMode !== "none" && (
          <div className="grid-2">
            <NumberField
              label="One-way distance"
              unit="km"
              value={profile.commuteKm}
              min={0}
              max={200}
              step={0.5}
              onChange={(v) => set("commuteKm", v)}
            />
            <NumberField
              label="One-way time"
              unit="min"
              value={profile.commuteMinutes}
              min={0}
              max={240}
              onChange={(v) => set("commuteMinutes", v)}
            />
          </div>
        )}
      </fieldset>

      <fieldset>
        <legend>Time outdoors</legend>
        <SelectField
          label="Main outdoor activity"
          value={profile.outdoorHabit}
          options={HABIT_LABELS}
          onChange={(v) => set("outdoorHabit", v)}
        />
        {profile.outdoorHabit !== "none" && (
          <div className="grid-2">
            <NumberField
              label="Duration"
              unit="min"
              value={profile.outdoorMinutes}
              min={0}
              max={240}
              onChange={(v) => set("outdoorMinutes", v)}
            />
            <SelectField
              label="Usual time"
              value={profile.preferredSlot}
              options={{ morning: "Morning", afternoon: "Afternoon", evening: "Evening" }}
              onChange={(v) => set("preferredSlot", v)}
            />
          </div>
        )}
      </fieldset>

      <fieldset>
        <legend>Home</legend>
        <div className="grid-2">
          <SelectField
            label="Cooking fuel"
            value={profile.cookingFuel}
            options={FUEL_LABELS}
            onChange={(v) => set("cookingFuel", v)}
          />
          <SelectField
            label="Winter heating"
            value={profile.heating}
            options={HEATING_LABELS}
            onChange={(v) => set("heating", v)}
          />
        </div>
        <SelectField
          label="Bedroom size"
          value={profile.roomSize}
          options={{
            small: "Small (about 10 m²)",
            medium: "Medium (about 15 m²)",
            large: "Large (about 25 m²)",
          }}
          onChange={(v) => set("roomSize", v)}
        />
        <CheckField
          label="We have an air purifier"
          checked={profile.hasPurifier}
          onChange={(v) => set("hasPurifier", v)}
        />
        {profile.hasPurifier && (
          <NumberField
            label="Purifier CADR, if known"
            unit="m³/h"
            value={profile.purifierCadr}
            min={0}
            max={2000}
            step={10}
            onChange={(v) => set("purifierCadr", v)}
          />
        )}
      </fieldset>

      <fieldset>
        <legend>Language for advice</legend>
        <div className="radio-row">
          {(["en", "hi"] as const).map((lang) => (
            <label key={lang} className="radio">
              <input
                type="radio"
                name="language"
                value={lang}
                checked={profile.language === lang}
                onChange={() => set("language", lang)}
              />
              {lang === "en" ? "English" : "हिन्दी (Hindi)"}
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
}
