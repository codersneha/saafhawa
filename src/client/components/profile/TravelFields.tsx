/**
 * Form sections for time spent outside the home: the daily commute and outdoor activity. Follow-up
 * questions appear only when the answer above them makes them relevant.
 */
import type { ReactElement } from "react";
import { COMMUTE_MODES, DAY_SLOTS, OUTDOOR_HABITS, PROFILE_LIMITS } from "../../../shared/types";
import { COMMUTE_LABELS, HABIT_LABELS, SLOT_LABELS } from "../../lib/labels";
import { NumberField, SelectField } from "../fields";
import type { SectionProps } from "./section";

/** Commute mode, distance and time. */
export function CommuteFields({ profile, set }: SectionProps): ReactElement {
  return (
    <fieldset>
      <legend>Daily commute</legend>
      <SelectField
        label="Main way of travel"
        value={profile.commuteMode}
        values={COMMUTE_MODES}
        labels={COMMUTE_LABELS}
        onChange={(v) => set("commuteMode", v)}
      />
      {profile.commuteMode !== "none" && (
        <div className="grid-2">
          <NumberField
            label="One-way distance"
            unit="km"
            value={profile.commuteKm}
            min={0}
            max={PROFILE_LIMITS.km}
            step={0.5}
            onChange={(v) => set("commuteKm", v)}
          />
          <NumberField
            label="One-way time"
            unit="min"
            value={profile.commuteMinutes}
            min={0}
            max={PROFILE_LIMITS.minutes}
            onChange={(v) => set("commuteMinutes", v)}
          />
        </div>
      )}
    </fieldset>
  );
}

/** Outdoor activity, its duration and usual time. */
export function OutdoorFields({ profile, set }: SectionProps): ReactElement {
  return (
    <fieldset>
      <legend>Time outdoors</legend>
      <SelectField
        label="Main outdoor activity"
        value={profile.outdoorHabit}
        values={OUTDOOR_HABITS}
        labels={HABIT_LABELS}
        onChange={(v) => set("outdoorHabit", v)}
      />
      {profile.outdoorHabit !== "none" && (
        <div className="grid-2">
          <NumberField
            label="Duration"
            unit="min"
            value={profile.outdoorMinutes}
            min={0}
            max={PROFILE_LIMITS.minutes}
            onChange={(v) => set("outdoorMinutes", v)}
          />
          <SelectField
            label="Usual time"
            value={profile.preferredSlot}
            values={DAY_SLOTS}
            labels={SLOT_LABELS}
            onChange={(v) => set("preferredSlot", v)}
          />
        </div>
      )}
    </fieldset>
  );
}
