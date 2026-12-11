import {randomUUID} from 'node:crypto';
import {issuePass, reportInputs} from '../../../../lib/report/access';
import {reportLink} from '../../../../lib/report/fromOrder';
import {fromBackOffice} from '../../../../lib/report/secretEqual';

/**
 * For the back office only (commerce API, Bearer SITE_BOOKINGS_SECRET): a free report the owner gives as a gift.
 * Staff enter the person's details; the report is checked exactly as a paid order's would be, and a pass is issued
 * with no payment behind it. Each gift gets its own id, so the PDF cache never mixes two gifts up.
 */
export async function POST(request) {
  if (!fromBackOffice(request)) return Response.json({error: 'Unauthorized.'}, {status: 401});
  const body = await request.json().catch(() => ({}));
  try {
    const inputs = reportInputs(body, {strict: true});
    const id = `gift_${randomUUID()}`;
    return Response.json({link: reportLink(issuePass({inputs, orderId: id, paymentId: id, currency: 'INR'}))});
  } catch (error) {
    return Response.json({error: error.message || 'Please check the details.'}, {status: error.status || 400});
  }
}
