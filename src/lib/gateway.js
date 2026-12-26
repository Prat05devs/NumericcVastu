import 'server-only';

/**
 * One request to a payment gateway (Razorpay, PayPal): {ok, status, data}. No readable answer within 15 seconds counts
 * as a failure, so a gateway that hangs never keeps the visitor waiting.
 */
export const askGateway = (url, init) => fetch(url, {...init, signal: AbortSignal.timeout(15000)})
  .then(async (res) => ({ok: res.ok, status: res.status, data: await res.json()}))
  .catch((error) => ({ok: false, status: error.name, data: null}));
