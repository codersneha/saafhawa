/**
 * What every household-form section receives: the current profile and a typed setter for one field.
 */
import type { Profile } from "../../../shared/types";

/** Sets one profile field; the key decides the value's type. */
export type Setter = <K extends keyof Profile>(key: K, value: Profile[K]) => void;

/** Props shared by every section of the household form. */
export interface SectionProps {
  profile: Profile;
  set: Setter;
}
