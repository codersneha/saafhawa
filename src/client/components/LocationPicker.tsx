import { useId, useState, type ReactElement } from "react";
import type { Place } from "../../shared/types";
import { locateDevice, usePlaceSearch } from "../lib/usePlaceSearch";

interface Props {
  place: Place | null;
  onChange: (place: Place) => void;
}

interface SuggestionProps {
  id: string;
  results: Place[];
  active: number;
  onChoose: (place: Place) => void;
}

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

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>): void => {
    if (!open || results.length === 0) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      search.setActive((i) => (i + step + results.length) % results.length);
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      const chosen = results[active];
      if (chosen) choose(chosen);
    } else if (event.key === "Escape") {
      search.setOpen(false);
    }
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
          onBlur={() => window.setTimeout(() => search.setOpen(false), 150)}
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
      <p className="hint" role="status" aria-live="polite">
        {place ? `Using ${place.name}${place.region ? `, ${place.region}` : ""}. ` : ""}
        {search.status}
      </p>
    </div>
  );
}
