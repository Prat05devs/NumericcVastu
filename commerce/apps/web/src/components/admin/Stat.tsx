import {Card, CardContent} from '@/components/ui/card';

/** One headline number with its label and a short note. */
export function Stat({label, value, foot}: {label: string; value: string; foot: string}) {
  return <Card><CardContent className="grid gap-1 pt-6"><span className="text-sm font-semibold text-muted-foreground">{label}</span><b className="truncate text-[28px] leading-tight font-extrabold text-deep tabular-nums">{value}</b><span className="text-xs text-muted-foreground">{foot}</span></CardContent></Card>;
}
