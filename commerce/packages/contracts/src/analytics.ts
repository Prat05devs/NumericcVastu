/**
 * Visitor counts for the back office: page views, funnel steps and link clicks from the main website and the
 * crystal shop. Anonymous by design: a random id per browser tab visit, no names, IP addresses or cookies.
 * Funnels and their steps are listed here once; the API accepts only these, and the back office shows them in order.
 */
export const ANALYTICS_SITES = ['main', 'shop'] as const;
export type AnalyticsSite = (typeof ANALYTICS_SITES)[number];

export type FunnelStep = {key: string; label: string; /** an alternative to the main path, shown beside the funnel */ side?: true};
export type Funnel = {label: string; site: AnalyticsSite; steps: FunnelStep[]};

export const FUNNELS = {
  report: {label: 'Complete report (PDF)', site: 'main', steps: [
    {key: 'viewed', label: 'Opened the report page or a free calculator'},
    {key: 'details', label: 'Entered their details'},
    {key: 'pay', label: 'Opened the payment window'},
    {key: 'paid', label: 'Paid'},
    {key: 'opened', label: 'Opened their report'},
  ]},
  consultation: {label: 'Consultations', site: 'main', steps: [
    {key: 'viewed', label: 'Opened a consultation page'},
    {key: 'checkout', label: 'Started booking'},
    {key: 'details', label: 'Gave their contact details'},
    {key: 'review', label: 'Reached review and pay'},
    {key: 'pay', label: 'Opened the payment window'},
    {key: 'paid', label: 'Paid'},
    {key: 'whatsapp', label: 'Booked on WhatsApp instead', side: true},
  ]},
  course: {label: 'Courses', site: 'main', steps: [
    {key: 'viewed', label: 'Opened a course page'},
    {key: 'checkout', label: 'Started enrolling'},
    {key: 'details', label: 'Gave their contact details'},
    {key: 'review', label: 'Reached review and pay'},
    {key: 'pay', label: 'Opened the payment window'},
    {key: 'paid', label: 'Paid'},
    {key: 'whatsapp', label: 'Enrolled on WhatsApp instead', side: true},
  ]},
  shop: {label: 'Crystal shop', site: 'shop', steps: [
    {key: 'viewed', label: 'Opened a product'},
    {key: 'cart', label: 'Added to cart'},
    {key: 'checkout', label: 'Opened checkout'},
    {key: 'pay', label: 'Opened the payment window'},
    {key: 'paid', label: 'Paid'},
  ]},
} as const satisfies Record<string, Funnel>;
export type FunnelId = keyof typeof FUNNELS;
export const isFunnelStep = (funnel: string, step: string) => (FUNNELS as Record<string, Funnel>)[funnel]?.steps.some((s) => s.key === step) ?? false;

/** One event as a browser sends it. `item` names what the step was about (an offer id or product slug). */
export type AnalyticsEventIn =
  | {kind: 'view'; session: string; path: string; referrer?: string}
  | {kind: 'step'; session: string; path: string; funnel: FunnelId; step: string; item?: string}
  | {kind: 'click'; session: string; path: string; target: string};

/** What GET /admin/analytics returns. Visits count browser-tab visits (one id per tab), not people. */
export type AnalyticsSummary = {
  from: string; to: string;
  totals: {views: number; visits: number};
  daily: {day: string; views: number; visits: number}[];
  pages: {site: AnalyticsSite; path: string; views: number; visits: number}[];
  referrers: {host: string; visits: number}[];
  devices: {device: string; visits: number}[];
  funnels: {id: FunnelId; steps: {key: string; visits: number}[]; items: {item: string; steps: Record<string, number>}[]}[];
  blog: {path: string; views: number; visits: number; clicks: {target: string; clicks: number; visits: number}[]}[];
};
