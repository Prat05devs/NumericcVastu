/**
 * A calendar date ("2026-11-19") as "19 Nov 2026" (or "19 November 2026" with long = true). It is parsed as local
 * midnight, so the server and the browser show the same day in any time zone.
 */
export const formatDate = (iso, long = false) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', {day: 'numeric', month: long ? 'long' : 'short', year: 'numeric'});
