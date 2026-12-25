import {COURIERS, findCourier, trackingLink, type Courier} from '@sc/contracts';
import {getSetting} from '../../lib/settings.js';
import type {ShippingProviderModule} from './types.js';

/** The built-in couriers, with any that staff changed or added in Settings → Delivery. */
export async function couriers(): Promise<Courier[]> {
  const own = (await getSetting('shipping'))?.couriers ?? [];
  return [...COURIERS.filter((c) => !findCourier(own, c.id)), ...own];
}
export const courierTrackingUrl = async (courier: string, trackingNo: string) => trackingLink(findCourier(await couriers(), courier), trackingNo);

/** Staff book with any courier and enter the tracking number; the customer gets the courier's tracking link. */
export const manual: ShippingProviderModule = {
  id: 'manual',
  label: 'Manual (staff enter courier and tracking number)',
  trackingUrl: courierTrackingUrl,
  async verifyWebhook() { return false; }, // manual shipments are updated from the back office
  parseWebhook() { return []; },
};
