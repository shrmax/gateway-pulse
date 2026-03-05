import { BaseChecker } from './base.checker';
import { StripeChecker } from './stripe.checker';
import { PaypalChecker } from './paypal.checker';
import { RazorpayChecker } from './razorpay.checker';
import { BraintreeChecker } from './braintree.checker';
import { SquareChecker } from './square.checker';
import { AdyenChecker } from './adyen.checker';
import { CustomChecker } from './custom.checker';
import { GatewayConfig } from '../types';
import { getGatewayConfig } from '../config/gateways.config';

export function createChecker(gateway: string | GatewayConfig, timeout: number): BaseChecker {
  if (typeof gateway === 'string') {
    const config = getGatewayConfig(gateway);
    if (!config) {
      throw new Error(`Unknown gateway string identifier provided: ${gateway}`);
    }

    const lowerStr = gateway.toLowerCase();
    switch (lowerStr) {
      case 'stripe':
        return new StripeChecker(config, timeout);
      case 'paypal':
        return new PaypalChecker(config, timeout);
      case 'razorpay':
        return new RazorpayChecker(config, timeout);
      case 'braintree':
        return new BraintreeChecker(config, timeout);
      case 'square':
        return new SquareChecker(config, timeout);
      case 'adyen':
        return new AdyenChecker(config, timeout);
      default:
        return new CustomChecker(config, timeout);
    }
  }

  return new CustomChecker(gateway, timeout);
}

export {
  BaseChecker,
  StripeChecker,
  PaypalChecker,
  RazorpayChecker,
  BraintreeChecker,
  SquareChecker,
  AdyenChecker,
  CustomChecker
};
