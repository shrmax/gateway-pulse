import { BaseNotifier } from './base.notifier';
import { AlertEvent } from '../types';
import { Logger } from '../utils/logger';

export class ConsoleNotifier extends BaseNotifier {
  public readonly name = 'Console';

  constructor(private logger: Logger) {
    super();
  }

  public async notify(event: AlertEvent): Promise<void> {
    try {
      const msg = this.formatMessage(event);
      
      const details = [
        `Timestamp: ${event.timestamp.toISOString()}`,
        `Latency: ${event.latency}ms`,
        `Source: ${event.source}`,
        `Indicator: ${event.indicator}`
      ];

      if (event.incidentUrl) {
         details.push(`Incident URL: ${event.incidentUrl}`);
      }
      
      const fullLog = `${msg}\n  ↳ ${details.join(' | ')}`;

      if (event.alertType === 'recovered') {
        this.logger.info(fullLog);
      } else if (event.alertType === 'down') {
        this.logger.error(fullLog);
      } else {
        this.logger.warn(fullLog);
      }
    } catch (e) {
      this.logger.error(`[ConsoleNotifier] An unexpected failure happened formatting print string. Error:`, e);
    }
  }
}
