import { BaseNotifier } from './base.notifier';
import { ConsoleNotifier } from './console.notifier';
import { SlackNotifier } from './slack.notifier';
import { WebhookNotifier } from './webhook.notifier';
import { EmailNotifier } from './email.notifier';
import { PagerdutyNotifier } from './pagerduty.notifier';
import { NotifyConfig } from '../types';
import { Logger } from '../utils/logger';

export function createNotifiers(config: NotifyConfig | undefined, logger: Logger): BaseNotifier[] {
  const notifiers: BaseNotifier[] = [];

  // Console is always active by default
  notifiers.push(new ConsoleNotifier(logger));

  if (!config) {
    return notifiers;
  }

  if (config.slack) {
    notifiers.push(new SlackNotifier(config.slack, logger));
  }

  if (config.webhook) {
    notifiers.push(new WebhookNotifier(config.webhook, logger));
  }

  if (config.email) {
    notifiers.push(new EmailNotifier(config.email, logger));
  }

  if (config.pagerduty) {
    notifiers.push(new PagerdutyNotifier(config.pagerduty, logger));
  }

  return notifiers;
}

export {
  BaseNotifier,
  ConsoleNotifier,
  SlackNotifier,
  WebhookNotifier,
  EmailNotifier,
  PagerdutyNotifier
};
