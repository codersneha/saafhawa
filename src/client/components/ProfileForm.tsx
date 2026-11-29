/**
 * Household form: composes the sections in ./profile/ and turns each field change into a new
 * profile. Holds no state of its own.
 */
import type { ReactElement } from "react";
import type { Profile } from "../../shared/types";
import { HomeFields, LanguageFields } from "./profile/HomeFields";
import { HouseholdFields } from "./profile/HouseholdFields";
import type { Setter } from "./profile/section";
import { CommuteFields, OutdoorFields } from "./profile/TravelFields";

interface Props {
  profile: Profile;
  onChange: (profile: Profile) => void;
}

/** Household and lifestyle questions, grouped into labelled fieldsets. */
export function ProfileForm({ profile, onChange }: Props): ReactElement {
  const set: Setter = (key, value) => onChange({ ...profile, [key]: value });
  return (
    <>
      <HouseholdFields profile={profile} set={set} />
      <CommuteFields profile={profile} set={set} />
      <OutdoorFields profile={profile} set={set} />
      <HomeFields profile={profile} set={set} />
      <LanguageFields profile={profile} set={set} />
    </>
  );
}
