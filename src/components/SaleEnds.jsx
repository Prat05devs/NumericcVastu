'use client';
import {useEffect, useRef, useState} from 'react';
import {Clock} from 'lucide-react';
import LocalizedContent from '../i18n/LocalizedContent';
import {getPrice} from '../data/offers';
import {bestSale} from '../lib/saleMath';
import {timeLeft} from '../lib/timeLeft';
import {useCurrency} from '../lib/useCurrency';
import {useSales} from './SaleProvider';

/**
 * When the sale price of this offer really ends, beside its price. The date is the sale's own end date from the back
 * office (Sales & festive themes, with "show countdown" on), the same for every visitor: never a timer that restarts,
 * because the price does go back up at that moment. onEnd runs once when it does.
 */
export default function SaleEnds({offer, onEnd}) {
  const sales = useSales();
  const currency = useCurrency();
  const [now, setNow] = useState(0);
  const ended = useRef(false);
  const sale = bestSale(sales, offer, getPrice(offer, currency), currency, now || Date.now())?.sale;
  const [endsAt] = useState(sale?.endsAt);
  useEffect(() => {
    if (!endsAt) return;
    const tick = () => {
      setNow(Date.now());
      if (Date.now() >= Date.parse(endsAt) && !ended.current) { ended.current = true; onEnd?.(); }
    };
    tick();
    const timer = setInterval(tick, 15_000);
    return () => clearInterval(timer);
  }, [endsAt]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!sale?.showCountdown) return null;
  const date = new Date(sale.endsAt).toLocaleDateString('en-IN', {day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata'});
  return <LocalizedContent><p className="nv-sale-ends"><Clock size={15} aria-hidden="true"/> <span>{`Sale price ends ${date}`}</span>{now > 0 && <b>{`${timeLeft(sale.endsAt, now)} left`}</b>}</p></LocalizedContent>;
}
