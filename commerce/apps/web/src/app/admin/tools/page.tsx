'use client';
import {useState} from 'react';
import {ReportTool, REPORT_TOOLS, type ReportKey} from '@/components/admin/ReportTool';
import {Badge} from '@/components/ui/badge';
import {cn} from '@/lib/utils';

/** Reports the team can make for anyone. The ones marked "In review" are not sold on the website yet. */
export default function Tools() {
  const [open, setOpen] = useState<ReportKey | null>(null);
  return <>
    <div><h2 className="m-0 text-[26px] font-extrabold text-deep">Tools</h2><p className="m-0 max-w-[70ch] text-muted-foreground">Make a free report for anyone, in English or Hindi. Reports marked “In review” are only here, not on the website, until they are approved.</p></div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {(Object.keys(REPORT_TOOLS) as ReportKey[]).map((key) => {
        const {title, text, icon: Icon, ready} = REPORT_TOOLS[key];
        return <button key={key} type="button" aria-pressed={open === key} onClick={() => setOpen(key)} className={cn('grid cursor-pointer content-start gap-2 rounded-2xl border bg-card p-5 text-left shadow-xs hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary', open === key && 'border-primary ring-1 ring-primary')}>
          <span className="flex items-center justify-between gap-2"><Icon className="size-6 text-primary" aria-hidden="true" /><Badge variant={ready ? 'success' : 'warning'}>{ready ? 'On sale' : 'In review'}</Badge></span>
          <b className="text-base text-deep">{title}</b>
          <span className="text-sm text-muted-foreground">{text}</span>
        </button>;
      })}
    </div>
    {open && <div key={open} ref={(el) => el?.scrollIntoView({block: 'nearest'})} className="scroll-mt-20 scroll-mb-4"><ReportTool report={open} onClose={() => setOpen(null)} /></div>}
  </>;
}
