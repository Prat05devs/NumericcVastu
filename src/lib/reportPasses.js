/**
 * Reports paid for in this browser, so they can be reopened without paying again (browser only). A pass is the
 * encrypted key to one report (lib/report/access.js).
 */
const STORE = 'nv-report-passes';
export const savedReports = () => { try { return JSON.parse(localStorage.getItem(STORE) || '{}'); } catch { return {}; } };
/** key: the report's own details on the calculators; without one, the payment ID. */
export const rememberReport = (value, key = `recovered|${value.paymentId}`) => { try { localStorage.setItem(STORE, JSON.stringify({...savedReports(), [key]: value})); } catch {} };
export const openReport = (pass, lang) => window.open(`/my-report/open?pass=${encodeURIComponent(pass)}&lang=${lang}`, '_blank', 'noopener');
