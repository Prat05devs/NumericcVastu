import type {TrackingSheet} from '@sc/contracts';

/**
 * Reads the supplier's tracking sheet (CSV, XLS or XLSX) in the browser; only the columns we use are sent on. Columns are
 * found by their heading, in any order, so the supplier can keep their own layout.
 */
type Row = TrackingSheet['rows'][number];
const HEADINGS: [keyof Row, RegExp][] = [
  ['trackingNo', /^(?!.*(link|url)).*(track|awb|way ?bill|docket|consignment)/i], ['orderCode', /order ?(no|num|id|code|#)|^order$/i], ['courier', /courier|carrier|logistic|shipp?(ing|ed) (company|by|partner)/i],
  ['phone', /phone|mobile|whats ?app|contact|cell/i], ['name', /name|buyer|customer|consignee|receiver/i],
];
const MAX_BYTES = 5_000_000;

/** Long numbers arrive from Excel as numbers; written out in full they are the ID again. */
const text = (cell: unknown) => (typeof cell === 'number' ? (Number.isSafeInteger(cell) ? String(cell) : cell.toFixed(0)) : String(cell ?? '')).trim();

export async function readTrackingSheet(file: File): Promise<{rows: Row[]} | {error: string}> {
  if (file.size > MAX_BYTES) return {error: 'This file is too large. Please keep only the columns needed.'};
  const {read, utils} = await import('@e965/xlsx'); // only loaded when a sheet is chosen
  let grid: unknown[][];
  try {
    // raw keeps CSV values as typed, so a leading zero or a long tracking ID is not turned into a rounded number.
    const book = read(await file.arrayBuffer(), {type: 'array', raw: true, codepage: 65001});
    const first = book.SheetNames[0] && book.Sheets[book.SheetNames[0]];
    grid = first ? utils.sheet_to_json<unknown[]>(first, {header: 1, raw: true, defval: '', blankrows: false}) : [];
  } catch { return {error: 'This file could not be read. Please upload a CSV or Excel file.'}; }

  let columns = new Map<keyof Row, number>();
  const head = grid.slice(0, 15).findIndex((line) => {
    columns = new Map();
    line.forEach((cell, i) => { const field = HEADINGS.find(([, words]) => words.test(text(cell)))?.[0]; if (field && !columns.has(field)) columns.set(field, i); });
    return columns.has('trackingNo') && (columns.has('phone') || columns.has('orderCode'));
  });
  if (head < 0) return {error: 'The sheet needs a heading row with at least “Phone” and “Tracking ID”.'};
  const at = (line: unknown[], field: keyof Row) => { const i = columns.get(field); return i === undefined ? '' : text(line[i]); };
  const rows = grid.slice(head + 1).map((line) => ({name: at(line, 'name'), phone: at(line, 'phone'), trackingNo: at(line, 'trackingNo'), courier: at(line, 'courier'), orderCode: at(line, 'orderCode')})).filter((r) => r.phone || r.trackingNo || r.name);
  if (!rows.length) return {error: 'The sheet has headings but no rows.'};
  if (rows.length > 500) return {error: 'Please upload at most 500 rows at a time.'};
  if (rows.some((r) => /^\d(\.\d+)?e\+\d+$/i.test(r.trackingNo) || /^\d(\.\d+)?e\+\d+$/i.test(r.phone))) return {error: 'Excel has shortened some numbers (like 1.23E+12), so digits are missing. Set those columns to “Text”, fill them in again and save.'};
  return {rows};
}
