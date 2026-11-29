/**
 * Form section for who lives at home: the count in each age group and any health conditions.
 */
import type { ReactElement } from "react";
import { HEALTH_CONDITIONS, PROFILE_LIMITS, type HealthCondition } from "../../../shared/types";
import { CONDITION_LABELS } from "../../lib/labels";
import { CheckField, NumberField } from "../fields";
import type { SectionProps } from "./section";

/** The age groups the form asks about, with their labels. */
const AGE_GROUPS = [
  ["adults", "Adults"],
  ["children", "Children"],
  ["seniors", "Over 65"],
] as const;

/** Household size and health conditions. */
export function HouseholdFields({ profile, set }: SectionProps): ReactElement {
  const toggleCondition = (condition: HealthCondition, on: boolean): void => {
    const others = profile.conditions.filter((c) => c !== condition);
    set("conditions", on ? [...others, condition] : others);
  };
  return (
    <fieldset>
      <legend>Who lives at home</legend>
      <div className="grid-3">
        {AGE_GROUPS.map(([key, label]) => (
          <NumberField
            key={key}
            label={label}
            value={profile[key]}
            min={0}
            max={PROFILE_LIMITS.people}
            onChange={(v) => set(key, v)}
          />
        ))}
      </div>
      {HEALTH_CONDITIONS.map((c) => (
        <CheckField
          key={c}
          label={CONDITION_LABELS[c]}
          checked={profile.conditions.includes(c)}
          onChange={(on) => toggleCondition(c, on)}
        />
      ))}
    </fieldset>
  );
}
