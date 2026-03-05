import { BaseChecker } from './base.checker';

export class SquareChecker extends BaseChecker {
  protected get gatewayName(): string {
    return 'Square';
  }
}
