import { GatewayConfig } from '../types';

export const KNOWN_GATEWAYS: Record<string, GatewayConfig> = {
  stripe: {
    name: 'Stripe',
    pingUrl: 'https://api.stripe.com/',
    statusPageUrl: 'https://status.stripe.com/api/v2/status.json',
    incidentUrl: 'https://status.stripe.com',
  },
  paypal: {
    name: 'PayPal',
    pingUrl: 'https://api.paypal.com/',
    statusPageUrl: 'https://status.paypal.com/api/v2/status.json',
    incidentUrl: 'https://status.paypal.com',
  },
  razorpay: {
    name: 'Razorpay',
    pingUrl: 'https://api.razorpay.com/',
    statusPageUrl: 'https://status.razorpay.com/api/v2/status.json',
    incidentUrl: 'https://status.razorpay.com',
  },
  braintree: {
    name: 'Braintree',
    pingUrl: 'https://api.braintreegateway.com/',
    statusPageUrl: 'https://status.braintreepayments.com/api/v2/status.json',
    incidentUrl: 'https://status.braintreepayments.com',
  },
  square: {
    name: 'Square',
    pingUrl: 'https://connect.squareup.com/',
    statusPageUrl: 'https://issquareup.com/api/v2/status.json',
    incidentUrl: 'https://issquareup.com',
  },
  adyen: {
    name: 'Adyen',
    pingUrl: 'https://checkout-test.adyen.com/',
    statusPageUrl: 'https://status.adyen.com/api/v2/status.json',
    incidentUrl: 'https://status.adyen.com',
  },
};

export function getGatewayConfig(name: string): GatewayConfig | undefined {
  return KNOWN_GATEWAYS[name.toLowerCase()];
}
