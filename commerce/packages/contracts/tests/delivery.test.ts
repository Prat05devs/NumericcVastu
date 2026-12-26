import {describe, expect, it} from 'vitest';
import {COURIERS, DELIVERY_TIME, deliveryWindow, findCourier, trackingLink} from '../src/delivery.js';

describe('delivery', () => {
  it('promises 7 to 10 days from payment, across a month end', () => {
    expect(DELIVERY_TIME).toBe('7 to 10 days');
    const {from, to} = deliveryWindow(new Date('2026-12-25T10:00:00Z'));
    expect([from.toISOString(), to.toISOString()]).toEqual(['2027-01-01T10:00:00.000Z', '2027-01-04T10:00:00.000Z']);
  });

  it('finds a courier however the supplier typed it', () => {
    for (const typed of ['Blue Dart', 'bluedart', 'BLUE-DART', ' Blue dart ']) expect(findCourier(COURIERS, typed)?.id).toBe('blue-dart');
    expect(findCourier(COURIERS, 'Some Local Courier')).toBeUndefined();
  });

  it('puts the tracking ID into the link, escaped, or opens the courier’s own page', () => {
    expect(trackingLink(findCourier(COURIERS, 'delhivery'), '1234 5/6')).toBe('https://www.delhivery.com/track-v2/package/1234%205%2F6');
    expect(trackingLink(findCourier(COURIERS, 'dtdc'), 'D123')).toBe('https://www.dtdc.com/track-your-shipment/');
    expect(trackingLink(undefined, 'X1')).toBeNull();
    for (const c of COURIERS) expect(c.trackingUrlTemplate).toMatch(/^https:\/\//);
  });
});
