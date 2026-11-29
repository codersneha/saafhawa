/**
 * The question form: where the household lives and how it lives, the submit button, the privacy
 * note and any error. It only collects answers; the parent decides what submitting does.
 */
import type { ReactElement, SyntheticEvent } from "react";
import type { Place, Profile } from "../../shared/types";
import { LocationPicker } from "./LocationPicker";
import { ProfileForm } from "./ProfileForm";

interface Props {
  place: Place | null;
  profile: Profile;
  loading: boolean;
  error: string;
  onPlace: (place: Place) => void;
  onProfile: (profile: Profile) => void;
  onSubmit: () => void;
}

/** Place and household questions with a submit button that reports progress. */
export function PlanForm(props: Props): ReactElement {
  const { place, profile, loading, error } = props;
  const submit = (event: SyntheticEvent<HTMLFormElement>): void => {
    event.preventDefault();
    props.onSubmit();
  };
  return (
    <form className="card form" onSubmit={submit} aria-labelledby="form-title" noValidate>
      <h1 id="form-title">Plan a cleaner-air day</h1>
      <p className="lead">
        Tell us where you live and how you live. We read today's air and build your plan.
      </p>
      <LocationPicker place={place} onChange={props.onPlace} />
      <ProfileForm profile={profile} onChange={props.onProfile} />
      <button type="submit" className="primary" disabled={loading} aria-describedby="privacy-note">
        {loading ? "Reading live air data…" : "Get my plan"}
      </button>
      <p id="privacy-note" className="muted small">
        Your answers stay in this browser. The server stores nothing about you.
      </p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
