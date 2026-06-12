import type { CartItemView } from '../../api/commerce';
import type { SessionUser } from '../../api/session';

export type PaymentType = 'wechatNative' | 'wechatH5';

export interface AddressFormValue {
  firstName: string;
  lastName: string;
  address1: string;
  address2: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  saveAddress: boolean;
}

export type AddressFormErrors = Partial<Record<keyof AddressFormValue, string>>;

export interface PaymentFormValue {
  paymentType: PaymentType;
}

export interface CheckoutStepProps {
  items: CartItemView[];
  totalAmount: number;
  user: SessionUser;
  shippingAddress: string;
  paymentSummary: string;
  addressForm: AddressFormValue;
  setAddressForm: (nextValue: AddressFormValue) => void;
  addressErrors: AddressFormErrors;
  paymentForm: PaymentFormValue;
  setPaymentForm: (nextValue: PaymentFormValue) => void;
}
