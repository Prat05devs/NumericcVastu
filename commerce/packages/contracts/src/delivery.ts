/** How shop orders reach the customer: the promised time, and the couriers the supplier ships with. */
export const DELIVERY_DAYS = {min: 7, max: 10} as const;
export const DELIVERY_TIME = `${DELIVERY_DAYS.min} to ${DELIVERY_DAYS.max} days`;
/** The dates between which an order placed at `from` should arrive. */
export function deliveryWindow(from: Date): {from: Date; to: Date} {
  const after = (days: number) => new Date(from.getTime() + days * 86_400_000);
  return {from: after(DELIVERY_DAYS.min), to: after(DELIVERY_DAYS.max)};
}

/**
 * Couriers staff can pick without any setup; Settings → Delivery can change these or add more. {tracking} is replaced by
 * the tracking ID. A link without it opens the courier's own tracking page, where the customer types the ID.
 * Every address was opened and checked on 25 December 2026.
 */
export type Courier = {id: string; name: string; trackingUrlTemplate?: string | undefined};
export const COURIERS: Courier[] = [
  {id: 'delhivery', name: 'Delhivery', trackingUrlTemplate: 'https://www.delhivery.com/track-v2/package/{tracking}'},
  {id: 'ekart', name: 'Ekart', trackingUrlTemplate: 'https://ekartlogistics.com/ekartlogistics-web/shipmenttrack/{tracking}'},
  {id: 'blue-dart', name: 'Blue Dart', trackingUrlTemplate: 'https://www.bluedart.com/trackdartresultthirdparty?trackFor=0&trackNo={tracking}'},
  {id: 'xpressbees', name: 'Xpressbees', trackingUrlTemplate: 'https://www.xpressbees.com/shipment/tracking?awbNo={tracking}'},
  {id: 'amazon', name: 'Amazon Shipping', trackingUrlTemplate: 'https://track.amazon.in/tracking/{tracking}'},
  {id: 'dtdc', name: 'DTDC', trackingUrlTemplate: 'https://www.dtdc.com/track-your-shipment/'},
  {id: 'shadowfax', name: 'Shadowfax', trackingUrlTemplate: 'https://www.shadowfax.in/track'},
  {id: 'trackon', name: 'Trackon', trackingUrlTemplate: 'https://trackon.in/courier-tracking'},
  {id: 'professional', name: 'The Professional Couriers', trackingUrlTemplate: 'https://www.tpcindia.com/'},
  {id: 'india-post', name: 'India Post', trackingUrlTemplate: 'https://www.indiapost.gov.in/'},
];
const key = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '');
/** Finds a courier by id or name, however it was typed ("Blue Dart", "bluedart", "BLUE-DART"). */
export const findCourier = (couriers: Courier[], typed: string) => couriers.find((c) => key(c.id) === key(typed) || key(c.name) === key(typed));
export const trackingLink = (courier: Courier | undefined, trackingNo: string) => courier?.trackingUrlTemplate?.replace('{tracking}', encodeURIComponent(trackingNo)) ?? null;

/** Indian states and union territories, as written in an address. */
export const INDIAN_STATES = ['Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'] as const;
/** What a PIN code tells the checkout. `known` is null when the directory could not be reached. */
export type PinPlace = {known: boolean | null; city: string; state: string; areas: string[]};
