import { useEffect, useId, useState } from "react";
import type { Place } from "../../shared/types";
import { searchPlaces } from "../lib/api";

interface Props {
  place: Place | null;
  onChange(place: Place): void;
}

const DEBOUNCE_MS = 300;
const MIN_QUERY = 2;
const COORD_DECIMALS = 2;

/** City search (ARIA 1.2 combobox) plus a device-location button. */
export function LocationPicker({ place, onChange }: Props) {
  const id = useId();
  const [query, setQuery] = useState(place ? place.name : "");
  const [results, setResults] = useState<Place[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (query.trim().length < MIN_QUERY || query === place?.name) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      searchPlaces(query.trim(), controller.signal)
        .then((found) => {
          setResults(found);
          setOpen(true);
          setActive(-1);
          setStatus(found.length ? `${found.length} places found` : "No Indian place found");
        })
        .catch(() => setStatus("Place search is unavailable right now"));
    }, DEBOUNCE_MS);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query, place?.name]);

  const choose = (next: Place): void => {
    onChange(next);
    setQuery(next.name);
    setOpen(false);
    setStatus(`Selected ${next.name}`);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>): void => {
    if (!open || results.length === 0) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (i + step + results.length) % results.length);
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      const chosen = results[active];
      if (chosen) choose(chosen);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  };

  const useDevice = (): void => {
    if (!("geolocation" in navigator)) {
      setStatus("Location is not available in this browser");
      return;
    }
    setStatus("Finding your location…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        choose({
          name: "Your area",
          region: `${coords.latitude.toFixed(COORD_DECIMALS)}, ${coords.longitude.toFixed(COORD_DECIMALS)}`,
          latitude: Number(coords.latitude.toFixed(COORD_DECIMALS)),
          longitude: Number(coords.longitude.toFixed(COORD_DECIMALS)),
        }),
      () => setStatus("Location permission was denied; search for your city instead"),
      { timeout: 10_000, maximumAge: 600_000 },
    );
  };

  const listId = `${id}-list`;
  return (
    <div className="location">
      <label htmlFor={`${id}-input`}>City, town or locality in India</label>
      <div className="location-row">
        <input
          id={`${id}-input`}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${id}-opt-${active}` : undefined}
          autoComplete="off"
          placeholder="e.g. Lucknow, Noida, Kolkata"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => window.setTimeout(() => setOpen(false), 150)}
          required
        />
        <button type="button" className="secondary" onClick={useDevice}>
          Use my location
        </button>
      </div>
      {open && results.length > 0 && (
        <div id={listId} role="listbox" className="suggestions" aria-label="Matching places">
          {results.map((r, i) => (
            <div
              key={`${r.latitude},${r.longitude}`}
              id={`${id}-opt-${i}`}
              role="option"
              tabIndex={-1}
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(r);
              }}
            >
              <strong>{r.name}</strong> <span>{r.region}</span>
            </div>
          ))}
        </div>
      )}
      <p className="hint" role="status" aria-live="polite">
        {place ? `Using ${place.name}${place.region ? `, ${place.region}` : ""}. ` : ""}
        {status}
      </p>
    </div>
  );
}
