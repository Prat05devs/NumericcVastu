'use client';
import {MULANKS, guidePath, mulankOf, rashiOf} from '@sc/contracts';
import Link from 'next/link';
import {useState} from 'react';
import {ProductCard, type Card} from './ui';

const DAYS = Array.from({length: 31}, (_, i) => i + 1);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** The longest each month can be: 29 days for February. */
const daysIn = (month: number) => new Date(2024, month, 0).getDate();
const ordinal = (n: number) => `${n}${n > 10 && n < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
/** How a day becomes one digit: 29 → “2 + 9 = 11, then 1 + 1 = 2”. */
function sum(day: number): string {
  const steps: string[] = [];
  for (let n = day; n > 9;) { const digits = [...String(n)].map(Number); const total = digits.reduce((a, b) => a + b, 0); steps.push(`${digits.join(' + ')} = ${total}`); n = total; }
  return steps.join(', then ');
}

/**
 * Tap the day you were born and the number, its planet and its pieces change at once: every answer is already in the page.
 * It opens on today’s number, so there is always something to see. The month is optional and adds the sun sign.
 */
export function BirthdayFinder({today, pieces, mainSite}: {today: number; pieces: Record<number, Card[]>; mainSite: string}) {
  const [day, setDay] = useState(today);
  const [month, setMonth] = useState<number | null>(null);
  const [touched, setTouched] = useState(false);
  const m = MULANKS[mulankOf(day) - 1]!;
  const rashi = month ? rashiOf(month, day) : null;
  const choose = (d: number) => { setDay(d); setTouched(true); if (month && d > daysIn(month)) setMonth(null); };
  /** Starts loading the photos when a day is pointed at, so they are there when it is tapped. */
  const warm = (d: number) => { for (const p of pieces[mulankOf(d)] ?? []) if (p.image) new Image().src = p.image.url; };
  return (
    <div className="w bf">
      <div className="bf-ask">
        <h2 className="disp" id="finder-h">Which day were you born?</h2>
        <p>Tap the day. Added down to one digit it gives your Mulank, the birth number that tradition links with a planet, a stone and a rudraksha.</p>
        <fieldset className="bf-days">
          <legend className="sr">Day of the month you were born</legend>
          <span className="bf-dot" aria-hidden="true" style={{transform: `translate(${((day - 1) % 7) * 100}%, ${Math.floor((day - 1) / 7) * 100}%)`}} />
          {DAYS.map((d) => <label key={d} className={mulankOf(d) === m.number ? 'same' : undefined} onPointerEnter={() => warm(d)}><input type="radio" name="birth-day" value={d} checked={d === day} onChange={() => choose(d)} />{d}</label>)}
        </fieldset>
        <fieldset className="bf-months">
          <legend>And the month, for your sun sign</legend>
          {MONTHS.map((name, i) => <label key={name}><input type="radio" name="birth-month" value={i + 1} checked={month === i + 1} disabled={day > daysIn(i + 1)} onChange={() => { setMonth(i + 1); setTouched(true); }} />{name}</label>)}
        </fieldset>
      </div>
      <div className="bf-answer">
        <div className="bf-head" aria-live="polite">
          <b className="bf-num" key={m.number}>{m.number}</b>
          <div>
            <p className="bf-why">{touched ? `Born on the ${ordinal(day)}` : `Today is the ${ordinal(day)}`}{day > 9 && <>: {sum(day)}</>}</p>
            <h3 className="disp">Mulank {m.number}, ruled by {m.planet}</h3>
            <p>{m.stone}, {m.mukhi} Mukhi Rudraksha and {m.gemstone}{rashi && <>. Your sun sign is <Link prefetch={false} className="lnk" href={guidePath('rashi', rashi.label)}>{rashi.label}</Link></>}.</p>
          </div>
        </div>
        <div className="bf-pieces" key={`p${m.number}`}>{(pieces[m.number] ?? []).map((p, i) => <div key={p.id} style={{'--i': i} as React.CSSProperties}><ProductCard p={p} /></div>)}</div>
        <div className="row"><Link prefetch={false} className="btn" href={guidePath('mulank', String(m.number))}>See everything for Mulank {m.number}</Link><a className="lnk" href={`${mainSite}/numerology-calculator`} target="_blank" rel="noopener noreferrer">Get your full chart</a></div>
        <p className="fine">Traditional associations, not a promise of results. Nothing you tap is stored.</p>
      </div>
    </div>
  );
}
