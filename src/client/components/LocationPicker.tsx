/**
 * Place search with keyboard-navigable suggestions and an optional 'use my location' button.
 */
import { useId, useState, type KeyboardEvent, type ReactElement } from "react";
import type { Place } from "../../shared/types";
import { comboboxCommand } from "../lib/combobox";
import { locateDevice, usePlaceSearch } from "../lib/usePlaceSearch";

interface Props {
  place: Place | null;
  onChange: (place: Place) => void;
}

/** Delay before closing the list on blur, so a click on an option still lands. */
const BLUR_CLOSE_MS = 150;

interface SuggestionProps {
  id: string;
  results: Place[];
  active: number;
  onChoose: (place: Place) => void;
}

/** The listbox of matching places; mouse-down chooses without blurring the input first. */
function Suggestions({ id, results, active, onChoose }: SuggestionProps): ReactElement {
  return (
    <div id={`${id}-list`} role="listbox" className="suggestions" aria-label="Matching places">
      {results.map((r, i) => (
        <div
          key={`${r.latitude},${r.longitude}`}
          id={`${id}-opt-${i}`}
          role="option"
          tabIndex={-1}
          aria-selected={i === active}
          onMouseDown={(e) => {
            e.preventDefault();
            onChoose(r);
          }}
        >
          <strong>{r.name}</strong> <span>{r.region}</span>
        </div>
      ))}
    </div>
  );
}

/** Live status line: the chosen place and the latest search or location message. */
function PlaceStatus({ place, status }: { place: Place | null; status: string }): ReactElement {
  const using = place ? `Using ${place.name}${place.region ? `, ${place.region}` : ""}. ` : "";
  return (
    <p className="hint" role="status" aria-live="polite">
      {using}
      {status}
    </p>
  );
}

/** City search (ARIA 1.2 combobox) plus a device-location button. */
export function LocationPicker({ place, onChange }: Props): ReactElement {
  const id = useId();
  const [query, setQuery] = useState(place ? place.name : "");
  const search = usePlaceSearch(query, place?.name);
  const { results, open, active } = search;

  const choose = (next: Place): void => {
    onChange(next);
    setQuery(next.name);
    search.setOpen(false);
    search.setStatus(`Selected ${next.name}`);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    const command = open ? comboboxCommand(event.key, active, results.length) : null;
    if (!command) return;
    if (command.kind === "close") {
      search.setOpen(false);
      return;
    }
    event.preventDefault();
    const chosen = results[command.index];
    if (command.kind === "move") search.setActive(() => command.index);
    else if (chosen) choose(chosen);
  };

  return (
    <div className="location">
      <label htmlFor={`${id}-input`}>City, town or locality in India</label>
      <div className="location-row">
        <input
          id={`${id}-input`}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${id}-opt-${active}` : undefined}
          autoComplete="off"
          placeholder="e.g. Lucknow, Noida, Kolkata"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => window.setTimeout(() => search.setOpen(false), BLUR_CLOSE_MS)}
          required
        />
        <button
          type="button"
          className="secondary"
          onClick={() => locateDevice(choose, search.setStatus)}
        >
          Use my location
        </button>
      </div>
      {open && results.length > 0 && (
        <Suggestions id={id} results={results} active={active} onChoose={choose} />
      )}
      <PlaceStatus place={place} status={search.status} />
    </div>
  );
}
