'use client';
import {useSales} from './SaleProvider';

/** Flakes laid out from their index, so the server and browser draw the same page. */
const FLAKES = Array.from({length: 24}, (_, i) => ({
  left: `${(i * 37 + 11) % 100}%`,
  size: `${13 + ((i * 5) % 12)}px`,
  duration: `${11 + ((i * 7) % 9)}s`,
  delay: `${-((i * 1.7) % 18).toFixed(1)}s`,
  drift: `${((i % 5) - 2) * 18}px`,
  opacity: 0.55 + ((i * 3) % 5) / 12,
}));

/** Draws the decoration a running sale chose in the back office (Sales & festive themes → Decoration). */
const DECORATIONS = {
  snow: () => <div className="festive-snow" aria-hidden="true">{FLAKES.map((f, i) => <span key={i} style={{left: f.left, fontSize: f.size, opacity: f.opacity, animationDuration: f.duration, animationDelay: f.delay, '--drift': f.drift}}>❄</span>)}</div>,
};

/** The API lists only sales running now (refreshed each minute), so the first one with a decoration is used. */
export default function FestiveDecoration() {
  const sale = useSales().find((s) => DECORATIONS[s.decoration]);
  const Decoration = sale && DECORATIONS[sale.decoration];
  return Decoration ? <Decoration/> : null;
}
