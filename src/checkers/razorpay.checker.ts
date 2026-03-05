import { BaseChecker } from './base.checker';

export class RazorpayChecker extends BaseChecker {
  protected get gatewayName(): string {
    return 'Razorpay';
  }
}
