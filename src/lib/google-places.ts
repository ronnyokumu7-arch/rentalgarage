// src/lib/google-places.ts
// Place search for location and address boxes, using Google Places (New).
//
// The key is NEXT_PUBLIC_GOOGLE_MAPS_API_KEY. It is visible in the browser by
// design (Google's Maps keys always are); it is protected by its restrictions in
// Google Cloud: only our web addresses, only the Places API, with a budget alert.
// Without a key, or if Google can't be reached, the boxes work as plain text.
//
// Results lean towards Kenya (where our agencies are today) without leaving out
// other countries.

const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";

export const placeSearchAvailable = API_KEY.length > 0;

/** Kenya's outline: results inside it rank first; places elsewhere still show. */
const KENYA = { south: -4.72, west: 33.9, north: 5.03, east: 41.91 };

export type PlaceSuggestion = {
  id: string;
  /** "Two Rivers Mall" */
  main: string;
  /** "Limuru Road, Nairobi, Kenya" */
  secondary: string;
  /** What is saved: "Two Rivers Mall, Limuru Road, Nairobi, Kenya" */
  full: string;
};

// Just the parts of Google's library we use (the full types aren't a direct dependency).
type Text = { text: string } | null;
type Prediction = { placeId: string; text: Text; mainText: Text; secondaryText: Text };
type PlacesLibrary = {
  AutocompleteSessionToken: new () => object;
  AutocompleteSuggestion: {
    fetchAutocompleteSuggestions(request: {
      input: string;
      sessionToken?: object;
      locationBias?: typeof KENYA;
      language?: string;
    }): Promise<{ suggestions: { placePrediction: Prediction | null }[] }>;
  };
};
type MapsWindow = Window & {
  google?: { maps?: { importLibrary?: (name: string) => Promise<unknown> } };
  __rgPlacesReady?: () => void;
};

let loading: Promise<PlacesLibrary> | null = null;

/** Loads Google's script once per page; later calls share it. */
function loadPlaces(): Promise<PlacesLibrary> {
  if (loading) return loading;
  loading = new Promise<PlacesLibrary>((resolve, reject) => {
    const w = window as MapsWindow;
    const ready = () => {
      const importLibrary = w.google?.maps?.importLibrary;
      if (!importLibrary) return reject(new Error("Google Maps did not load"));
      importLibrary("places").then((lib) => resolve(lib as PlacesLibrary), reject);
    };
    if (w.google?.maps?.importLibrary) return ready();
    w.__rgPlacesReady = ready;
    const script = document.createElement("script");
    script.src =
      `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(API_KEY)}` +
      "&v=weekly&loading=async&libraries=places&callback=__rgPlacesReady";
    script.async = true;
    script.onerror = () => reject(new Error("Google Maps could not be reached"));
    document.head.appendChild(script);
  }).catch((error) => {
    loading = null; // let a later search try again
    throw error;
  });
  return loading;
}

/**
 * One search "session" per box: Google groups the searches made while someone
 * types towards one place. Start a new one after a place is picked.
 */
export async function newPlaceSession(): Promise<object | null> {
  if (!placeSearchAvailable) return null;
  try {
    const lib = await loadPlaces();
    return new lib.AutocompleteSessionToken();
  } catch {
    return null;
  }
}

export async function searchPlaces(input: string, session: object | null): Promise<PlaceSuggestion[]> {
  if (!placeSearchAvailable) return [];
  const lib = await loadPlaces();
  const { suggestions } = await lib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
    input,
    sessionToken: session ?? undefined,
    locationBias: KENYA,
    language: "en",
  });
  return suggestions.flatMap(({ placePrediction: p }) => {
    const full = p?.text?.text?.trim();
    if (!p || !full) return [];
    return [{ id: p.placeId, main: p.mainText?.text || full, secondary: p.secondaryText?.text || "", full }];
  });
}
