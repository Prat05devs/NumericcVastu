/**
 * Quotes a value for CSV. A value that a spreadsheet would run as a formula (=, +, -, @) is made plain text, as is a
 * phone number with its + sign; plain negative numbers are left alone. */
function cell(value: unknown): string {
  const t = String(value ?? '').replace(/\r?\n/g, ' ');
  const text = /^[=+\-@\t]/.test(t) && !/^-\d+(\.\d+)?$/.test(t) ? `'${t}` : t;
  return /[",]/.test(text) || text !== t ? `"${text.replace(/"/g, '""')}"` : text;
}
/** A CSV file that Excel and Google Sheets open directly, with ₹ and Hindi text intact. */
export const csv = (rows: unknown[][]) => '\uFEFF' + rows.map((row) => row.map(cell).join(',')).join('\r\n');
