import {z} from 'zod';

/**
 * The numerology reports (PDFs). The website makes them (src/lib/report/models there); `report` chooses which one, and
 * the other fields are the details it is made from. Staff make them free of charge with the back office's Tools.
 */
const text = (max: number) => z.string().trim().max(max);
const birthday = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter the date of birth.');
const person = {name: text(80).min(1, 'Enter the name.'), dob: birthday};
const phone = text(20).regex(/^\+?[\d\s-]{6,20}$/, 'Enter a phone number using digits only.');
const gender = z.enum(['male', 'female', '']).default('');
const fullDetails = {...person, phone, gender, partnerDob: z.union([z.literal(''), birthday]).default(''), relationshipStatus: z.enum(['unspecified', 'single', 'developing', 'committed']).default('unspecified')};
export const ReportDetails = z.discriminatedUnion('report', [
  z.object({report: z.literal('complete'), ...fullDetails}),
  z.object({report: z.literal('year-2027'), ...fullDetails}),
  z.object({report: z.literal('name'), ...person, otherNames: text(300).default('')}),
  z.object({report: z.literal('mobile'), ...person, phone, otherPhones: text(300).default('')}),
  z.object({report: z.literal('compatibility'), ...person, gender, partnerName: text(80).min(1), partnerDob: birthday, partnerGender: gender, stage: z.enum(['considering', 'married']).default('considering')}),
]);
export type ReportDetails = z.infer<typeof ReportDetails>;
export type ReportKey = ReportDetails['report'];
export const ReportKey = z.enum(ReportDetails.options.map((o) => o.shape.report.value) as [ReportKey, ...ReportKey[]]);

/** A report sold beside the pieces at the shop's checkout. `alonePaise` is its price on the website, shown for comparison. */
export type ShopReport = {report: ReportKey; title: string; text: string; pricePaise: string; alonePaise: string};
/**
 * The reports the shop offers, in the order shown. To offer another one once the owner has approved it and set its
 * price, add a line; 2027, name and mobile need nothing the checkout does not already ask. The complete report costs
 * the same here as with a course or consultation (src/data/offers.ts on the website; the owner, 25 December 2026).
 */
export const SHOP_REPORTS: ShopReport[] = [
  {report: 'complete', title: 'Complete Numerology Report', pricePaise: '49900', alonePaise: '69900',
    text: 'A 19-chapter personal PDF in English and Hindi: your grids, name and phone numbers, missing numbers with remedies, and six years ahead.'},
];
