import axios from 'axios';
import { BaseNotifier } from './base.notifier';
import { AlertEvent } from '../types';
import { Logger } from '../utils/logger';

export class SlackNotifier extends BaseNotifier {
  public readonly name = 'Slack';

  constructor(private webhookUrl: string, private logger: Logger) {
    super();
  }

  public async notify(event: AlertEvent): Promise<void> {
    try {
      const isRecovered = event.alertType === 'recovered';
      const statusEmoji = isRecovered ? '✅' : '🚨';
      const stateStr = isRecovered ? 'RECOVERED' : event.alertType.toUpperCase();
      const color = isRecovered ? '#36a64f' : '#ff0000';

      const payload: any = {
        attachments: [
          {
            color: color,
            blocks: [
              {
                type: 'header',
                text: {
                  type: 'plain_text',
                  text: `${statusEmoji} ${event.gateway} is ${stateStr}`,
                  emoji: true,
                },
              },
              {
                type: 'section',
                fields: [
                  {
                    type: 'mrkdwn',
                    text: `*Status:*\n${event.description}`,
                  },
                  {
                    type: 'mrkdwn',
                    text: `*Latency:*\n${event.latency}ms`,
                  },
                ],
              },
              {
                type: 'context',
                elements: [
                  {
                    type: 'plain_text',
                    text: `Timestamp: ${event.timestamp.toISOString()}`,
                  },
                ],
              },
            ],
          },
        ],
      };

      // Append incident Url safely if it inherently exists inside config specs
      if (event.incidentUrl) {
        payload.attachments[0].blocks[1].fields.push({
           type: 'mrkdwn',
           text: `*Incident URL:*\n<${event.incidentUrl}|View Status Page>`
        });
      }

      await axios.post(this.webhookUrl, payload, { timeout: 10000 });
    } catch (err) {
      this.logger.error(`[SlackNotifier] Failed silently posting blocks to webhook. Error:`, err);
    }
  }
}
