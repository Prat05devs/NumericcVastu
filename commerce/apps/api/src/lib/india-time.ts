/** A moment as India's date and clock (UTC+5:30, no daylight saving): ['2026-12-26', '09:30']. */
export const istTime = (d: Date) => new Date(d.getTime() + 5.5 * 3_600_000).toISOString().slice(0, 16).split('T') as [string, string];
/** The moment a date begins in India. */
export const istMidnight = (day: string) => new Date(`${day}T00:00:00+05:30`);
