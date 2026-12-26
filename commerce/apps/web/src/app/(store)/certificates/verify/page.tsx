'use client';
import {Suspense, useCallback, useEffect, useState} from 'react';
import {useSearchParams} from 'next/navigation';
import Link from 'next/link';
import {get} from '@/lib/client';
import {date} from '@/lib/format';

type Cert = {issuer: string; reportNo: string; reportType: string; issuedOn: string | null; product: {title: string; slug: string}; sku: string; disclosure: Record<string, string>; isDemo: boolean};

function Verify() {
  const asked = useSearchParams().get('reportNo') ?? '';
  const [no, setNo] = useState(asked);
  const [cert, setCert] = useState<Cert | null>(null);
  const [error, setError] = useState('');
  const check = useCallback(async (reportNo: string) => {
    setError('');
    const r = await get<Cert>(`/certificates/verify/${encodeURIComponent(reportNo.trim())}`);
    setCert(r.ok ? r.data : null);
    if (!r.ok) setError(r.error.message);
  }, []);
  useEffect(() => { if (asked) void check(asked); }, [asked, check]);
  return (
    <div className="w narrow">
      <h1 className="disp">Check a lab report</h1>
      <p>Type the number printed on your report. Only reports we have checked with the laboratory are shown here.</p>
      <form className="card step" onSubmit={(e) => { e.preventDefault(); void check(no); }}>
        <div className="field"><label htmlFor="report">Report number</label><input id="report" className="in" value={no} onChange={(e) => setNo(e.target.value)} required /></div>
        {error && <p className="note bad" role="alert">{error}</p>}
        <button className="btn">Check</button>
      </form>
      {cert && (
        <section className="card step" role="status">
          <h2>{cert.issuer}, report {cert.reportNo}</h2>
          {cert.isDemo && <p className="note warn">This is a sample record.</p>}
          <p>{cert.reportType}{cert.issuedOn && `, issued ${date(cert.issuedOn)}`}, for <Link className="lnk" href={`/products/${cert.product.slug}`}>{cert.product.title}</Link>.</p>
          {Object.entries(cert.disclosure).length > 0 && <div className="facts">{Object.entries(cert.disclosure).map(([k, v]) => <div key={k}><span>{k}</span>{v}</div>)}</div>}
        </section>
      )}
    </div>
  );
}

export default function VerifyPage() {
  return <Suspense fallback={<div className="w narrow"><p className="muted">Loading…</p></div>}><Verify /></Suspense>;
}
