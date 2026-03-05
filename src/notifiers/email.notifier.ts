import * as nodemailer from 'nodemailer';
import { BaseNotifier } from './base.notifier';
import { AlertEvent, EmailConfig } from '../types';
import { Logger } from '../utils/logger';

export class EmailNotifier extends BaseNotifier {
  public readonly name = 'Email';
  private transporter: nodemailer.Transporter;

  constructor(private config: EmailConfig, private logger: Logger) {
    super();
    this.transporter = nodemailer.createTransport({
      host: this.config.host,
      port: this.config.port,
      secure: this.config.secure ?? false,
      auth: {
        user: this.config.user,
        pass: this.config.pass,
      },
    });
  }

  public async notify(event: AlertEvent): Promise<void> {
    try {
      const isRecovered = event.alertType === 'recovered';
      const statusStr = isRecovered ? 'RECOVERED' : 'DOWN';
      const subject = `[gateway-pulse] ${event.gateway} is ${statusStr}`;

      const color = isRecovered ? '#36a64f' : '#ff0000';
      const toStr = Array.isArray(this.config.to) ? this.config.to.join(', ') : this.config.to;

      const html = `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
          <h2 style="color: ${color}; border-bottom: 2px solid ${color}; padding-bottom: 10px;">
            ${subject}
          </h2>
          <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
            <tr>
              <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold; width: 30%;">Gateway</td>
              <td style="padding: 10px; border-bottom: 1px solid #eee;">${event.gateway}</td>
            </tr>
            <tr>
              <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold;">Status</td>
              <td style="padding: 10px; border-bottom: 1px solid #eee;">${event.status.toUpperCase()}</td>
            </tr>
            <tr>
              <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold;">Indicator</td>
              <td style="padding: 10px; border-bottom: 1px solid #eee;">${event.indicator.toUpperCase()}</td>
            </tr>
            <tr>
              <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold;">Latency</td>
              <td style="padding: 10px; border-bottom: 1px solid #eee;">${event.latency}ms</td>
            </tr>
            <tr>
              <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold;">Description</td>
              <td style="padding: 10px; border-bottom: 1px solid #eee;">${event.description}</td>
            </tr>
            <tr>
              <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold;">Timestamp</td>
              <td style="padding: 10px; border-bottom: 1px solid #eee;">${event.timestamp.toISOString()}</td>
            </tr>
            ${event.incidentUrl ? `
            <tr>
              <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold;">Incident URL</td>
              <td style="padding: 10px; border-bottom: 1px solid #eee;"><a href="${event.incidentUrl}">${event.incidentUrl}</a></td>
            </tr>
            ` : ''}
          </table>
          <p style="font-size: 12px; color: #999; margin-top: 30px; text-align: center;">
            Sent automatically by gateway-pulse monitor
          </p>
        </div>
      `;

      await this.transporter.sendMail({
        from: this.config.from || '"Gateway Pulse" <no-reply@gateway-pulse.local>',
        to: toStr,
        subject,
        html,
      });
    } catch (err) {
      this.logger.error(`[EmailNotifier] Failed silently sending email dispatch. Error:`, err);
    }
  }
}
