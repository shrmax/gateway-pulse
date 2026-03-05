import { BaseChecker } from './base.checker';
import { GatewayConfig, CheckResult, JsonObject, GatewayStatus, StatusIndicator } from '../types';

export class StripeChecker extends BaseChecker {
  protected get gatewayName(): string {
    return 'Stripe';
  }

  protected parseStatusPage(data: JsonObject): Partial<CheckResult> {
    const standard = super.parseStatusPage(data);
    if (standard.status && standard.status !== 'unknown') {
      return standard;
    }

    // Stripe has sometimes used a non-standard JSON payload without an explicit 'indicator' key
    // E.g. {"status": "up"}
    let status: GatewayStatus = 'unknown';
    let indicator: StatusIndicator = 'none';

    if (data.status === 'success' || data.status === 'up') {
       status = 'up';
       indicator = 'none';
    } else if (data.status === 'down') {
       status = 'down';
       indicator = 'critical';
    } else if (data.status === 'degraded' || data.status === 'warning') {
       status = 'degraded';
       indicator = 'minor';
    }

    if (status !== 'unknown') {
       return {
         status,
         indicator,
         description: 'Status identified from custom non-standard payload',
         source: 'statuspage',
         raw: data
       };
    }

    return { raw: data };
  }
}
