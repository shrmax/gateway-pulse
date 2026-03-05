import axios from 'axios';
import { BaseNotifier } from './base.notifier';
import { AlertEvent } from '../types';
import { Logger } from '../utils/logger';

export class WebhookNotifier extends BaseNotifier {
  public readonly name = 'Webhook';

  constructor(private url: string, private logger: Logger) {
    super();
  }

  public async notify(event: AlertEvent): Promise<void> {
    try {
      await axios.post(this.url, event, {
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'gateway-pulse'
        },
        timeout: 10000
      });
    } catch (err) {
      this.logger.error(`[WebhookNotifier] Failed silently posting JSON to user-defined webhook. Error:`, err);
    }
  }
}
