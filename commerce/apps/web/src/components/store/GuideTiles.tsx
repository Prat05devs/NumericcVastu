import Link from 'next/link';
import type {GuideEntry} from './guides';

/** Photo tiles, one per purpose, Rashi or Mulank. */
export function GuideTiles({entries}: {entries: GuideEntry[]}) {
  return (
    <div className={`gtiles ${entries[0]?.code ?? ''}`}>
      {entries.map((e) => (
        <Link prefetch={false} key={e.href} className="gtile" href={e.href}>
          <span className="pic"><img src={e.photo} alt="" width={480} height={e.code === 'rashi' ? 320 : 480} loading="lazy" decoding="async" /></span>
          <b>{e.title}</b><span>{e.note}</span>
        </Link>
      ))}
    </div>
  );
}
