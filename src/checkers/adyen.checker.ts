import { BaseChecker } from './base.checker';

export class AdyenChecker extends BaseChecker {
  protected get gatewayName(): string {
    return 'Adyen';
  }
}
