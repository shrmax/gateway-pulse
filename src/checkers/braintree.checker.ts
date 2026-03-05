import { BaseChecker } from './base.checker';

export class BraintreeChecker extends BaseChecker {
  protected get gatewayName(): string {
    return 'Braintree';
  }
}
