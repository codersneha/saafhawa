/**
 * Form sections about the home itself: cooking fuel, heating, the bedroom and its purifier, and the
 * language the advice is written in.
 */
import type { ReactElement } from "react";
import {
  COOKING_FUELS,
  HEATING_TYPES,
  LANGUAGES,
  PROFILE_LIMITS,
  ROOM_SIZES,
} from "../../../shared/types";
import { FUEL_LABELS, HEATING_LABELS, LANGUAGE_LABELS, ROOM_LABELS } from "../../lib/labels";
import { CheckField, NumberField, SelectField } from "../fields";
import type { SectionProps } from "./section";

/** Step for the purifier CADR input, m³/h. */
const CADR_STEP = 10;

/** Bedroom size and the purifier in it. */
function BedroomFields({ profile, set }: SectionProps): ReactElement {
  return (
    <>
      <SelectField
        label="Bedroom size"
        value={profile.roomSize}
        values={ROOM_SIZES}
        labels={ROOM_LABELS}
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
          max={PROFILE_LIMITS.cadr}
          step={CADR_STEP}
          onChange={(v) => set("purifierCadr", v)}
        />
      )}
    </>
  );
}

/** Cooking fuel, heating, bedroom and purifier. */
export function HomeFields({ profile, set }: SectionProps): ReactElement {
  return (
    <fieldset>
      <legend>Home</legend>
      <div className="grid-2">
        <SelectField
          label="Cooking fuel"
          value={profile.cookingFuel}
          values={COOKING_FUELS}
          labels={FUEL_LABELS}
          onChange={(v) => set("cookingFuel", v)}
        />
        <SelectField
          label="Winter heating"
          value={profile.heating}
          values={HEATING_TYPES}
          labels={HEATING_LABELS}
          onChange={(v) => set("heating", v)}
        />
      </div>
      <BedroomFields profile={profile} set={set} />
    </fieldset>
  );
}

/** Language for the AI-written advice. */
export function LanguageFields({ profile, set }: SectionProps): ReactElement {
  return (
    <fieldset>
      <legend>Language for advice</legend>
      <div className="radio-row">
        {LANGUAGES.map((lang) => (
          <label key={lang} className="radio">
            <input
              type="radio"
              name="language"
              value={lang}
              checked={profile.language === lang}
              onChange={() => set("language", lang)}
            />
            {LANGUAGE_LABELS[lang]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
