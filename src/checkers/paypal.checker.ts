import { BaseChecker } from './base.checker';
import { GatewayConfig, CheckResult, JsonObject, GatewayStatus, StatusIndicator } from '../types';

export class PaypalChecker extends BaseChecker {
  protected get gatewayName(): string {
    return 'PayPal';
  }

  protected parseStatusPage(data: JsonObject): Partial<CheckResult> {
    const standard = super.parseStatusPage(data);
    if (standard.status && standard.status !== 'unknown') {
      return standard;
    }

    let status: GatewayStatus = 'unknown';
    let indicator: StatusIndicator = 'none';

    // Defend against PayPal's variation keys inside status responses
    const targetStatus = String(data.status ?? data.state ?? '').toLowerCase();

    if (targetStatus.includes('success') || targetStatus.includes('up') || targetStatus === '1') {
       status = 'up';
       indicator = 'none';
    } else if (targetStatus.includes('down') || targetStatus === '0') {
       status = 'down';
       indicator = 'critical';
    } else if (targetStatus.includes('degraded') || targetStatus.includes('warning') || targetStatus.includes('issue')) {
       status = 'degraded';
       indicator = 'minor';
    }

    if (status !== 'unknown') {
       return {
         status,
         indicator,
         description: typeof data.message === 'string' ? data.message : 'Determined from non-standard properties',
         source: 'statuspage',
         raw: data
       };
    }

    return { raw: data };
  }
}
