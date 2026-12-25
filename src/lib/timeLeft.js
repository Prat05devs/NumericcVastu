/** Time until `end`, to the minute: "2d 4h 10m". */
export function timeLeft(end, now) {
  const ms = Math.max(0, new Date(end).getTime() - now);
  const d = Math.floor(ms / 86_400_000), h = Math.floor((ms % 86_400_000) / 3_600_000), m = Math.floor((ms % 3_600_000) / 60_000);
  return d ? `${d}d ${h}h ${m}m` : `${h}h ${m}m`;
}
