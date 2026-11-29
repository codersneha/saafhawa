/**
 * Debounced place search hook and the browser geolocation helper.
 */
import { useEffect, useState } from "react";
import type { Place } from "../../shared/types";
import { searchPlaces } from "./api";

const DEBOUNCE_MS = 300;
const MIN_QUERY = 2;
const COORD_DECIMALS = 2;

/** State of the place search: results, listbox state, active option and live status text. */
export interface PlaceSearch {
  results: Place[];
  open: boolean;
  active: number;
  status: string;
  setOpen: (open: boolean) => void;
  setActive: (update: (index: number) => number) => void;
  setStatus: (status: string) => void;
}

/** Debounced, cancellable place search for the combobox. Skips the query once a place is chosen. */
export function usePlaceSearch(query: string, chosenName: string | undefined): PlaceSearch {
  const [results, setResults] = useState<Place[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (query.trim().length < MIN_QUERY || query === chosenName) return;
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
  }, [query, chosenName]);

  return { results, open, active, status, setOpen, setActive, setStatus };
}

/** Reads the device location, rounded to about 1 km before it leaves the browser. */
export function locateDevice(
  onPlace: (place: Place) => void,
  onStatus: (text: string) => void,
): void {
  if (!("geolocation" in navigator)) {
    onStatus("Location is not available in this browser");
    return;
  }
  onStatus("Finding your location…");
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      const latitude = Number(coords.latitude.toFixed(COORD_DECIMALS));
      const longitude = Number(coords.longitude.toFixed(COORD_DECIMALS));
      onPlace({
        name: "Your area",
        region: `${latitude.toFixed(COORD_DECIMALS)}, ${longitude.toFixed(COORD_DECIMALS)}`,
        latitude,
        longitude,
      });
    },
    () => onStatus("Location permission was denied; search for your city instead"),
    { timeout: 10_000, maximumAge: 600_000 },
  );
}
