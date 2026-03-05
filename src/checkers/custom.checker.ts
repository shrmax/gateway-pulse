import { BaseChecker } from './base.checker';
import { GatewayConfig } from '../types';

export class CustomChecker extends BaseChecker {
  constructor(config: GatewayConfig, timeout: number) {
    super(config, timeout);
  }

  protected get gatewayName(): string {
    return this.config.name;
  }
}
