'use client';
import {createContext, useContext, useState} from 'react';
import LocalizedContent from '../i18n/LocalizedContent';
import CouponBox from './CouponBox';

/**
 * The coupon chosen at checkout, shared by the order summary (where it is entered and the price updates at once)
 * and the checkout steps (which send it with the order). The server checks the code again when the order is made.
 */
const CouponContext = createContext(null);
export function CheckoutCouponProvider({children}) {
  const [coupon, setCoupon] = useState(null);
  const [phone, setPhone] = useState('');
  return <CouponContext.Provider value={{coupon, setCoupon, phone, setPhone}}>{children}</CouponContext.Provider>;
}
export const useCheckoutCoupon = () => useContext(CouponContext);

/** Sale line, coupon box and the amount payable in the order summary. */
export function SummaryPrice({offer, couponEnabled}) {
  const {coupon, setCoupon, phone} = useCheckoutCoupon();
  return <LocalizedContent><>
    {offer.sale && <div className="co-summary__sale"><span>{offer.sale.name}</span><span><s>{offer.listPriceLabel}</s> −{offer.sale.discountLabel}</span></div>}
    {couponEnabled && <CouponBox offerId={offer.id} phone={phone} applied={coupon} onChange={setCoupon} compact/>}
    <div className="co-summary__total"><span>Amount payable</span><strong translate="no">{coupon?.total || offer.priceLabel}</strong></div>
  </></LocalizedContent>;
}
