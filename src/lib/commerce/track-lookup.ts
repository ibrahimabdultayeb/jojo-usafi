import { getDictionary } from "@/lib/i18n";
import { emptyTrackState, type TrackState } from "./state";

export type TrackLookup = (previous: TrackState, formData: FormData) => Promise<TrackState>;

/**
 * Track Order with no connection (MOBILE-REDESIGN-PLAN item 5, audit S6 part a).
 *
 * The lookup is a server action. When the phone has no connection the call itself
 * rejects, and a rejected form action is thrown to the route's error boundary: the
 * whole page used to be replaced by the general error screen and the order number
 * and phone the shopper typed were lost.
 *
 * This answers a failed call exactly as the server answers a failed database read
 * (`trackOrderAction` returns `track.unavailable`), in the page's language taken from
 * the form's own `locale` field, so the page keeps the form and shows its existing
 * "We could not look that up just now" message with the Try Again button.
 */
export function withUnavailableFallback(lookup: TrackLookup): TrackLookup {
  return async (previous, formData) => {
    try {
      return await lookup(previous, formData);
    } catch {
      const t = getDictionary(formData.get("locale") === "sw" ? "sw" : "en");
      return { ...emptyTrackState, error: t.track.unavailable };
    }
  };
}
