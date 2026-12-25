/** Sales report: paid sales from the website (courses, consultations, reports) and the crystal shop, by India-time day. */
export type SalesFigures = {sales: number; discountMinor: string; receivedMinor: string; refundedMinor: string};
export type SalesReport = {
  from: string;
  to: string;
  /** One entry per currency; rupees and dollars are never added together. */
  totals: (SalesFigures & {currency: string})[];
  /** What sold, biggest first. `kind` is course, consultation, report or shop. */
  items: (SalesFigures & {currency: string; kind: string; name: string})[];
  /** Only days with a sale. */
  days: (SalesFigures & {currency: string; day: string})[];
};
