import axios from 'axios';
import { BaseNotifier } from './base.notifier';
import { AlertEvent } from '../types';
import { Logger } from '../utils/logger';

export class PagerdutyNotifier extends BaseNotifier {
  public readonly name = 'PagerDuty';
  private readonly PD_URL = 'https://events.pagerduty.com/v2/enqueue';

  constructor(private integrationKey: string, private logger: Logger) {
    super();
  }

  public async notify(event: AlertEvent): Promise<void> {
    try {
      const isRecovered = event.alertType === 'recovered';
      const eventAction = isRecovered ? 'resolve' : 'trigger';
      // Map generic indicators to PagerDuty severities
      let severity = 'info';
      if (event.indicator === 'critical') severity = 'critical';
      else if (event.indicator === 'major') severity = 'error';
      else if (event.indicator === 'minor') severity = 'warning';

      const payload = {
        routing_key: this.integrationKey,
        event_action: eventAction,
        dedup_key: `gateway-pulse-${event.gateway}`,
        payload: {
          summary: this.formatMessage(event),
          severity,
          source: event.source,
          timestamp: event.timestamp.toISOString(),
          custom_details: {
            latency: event.latency,
            description: event.description,
            incidentUrl: event.incidentUrl,
            rawResult: event.raw,
          }
        }
      };

      await axios.post(this.PD_URL, payload, { timeout: 10000 });
    } catch (err) {
      this.logger.error(`[PagerdutyNotifier] Failed silently posting trigger to PagerDuty endpoint. Error:`, err);
    }
  }
}
