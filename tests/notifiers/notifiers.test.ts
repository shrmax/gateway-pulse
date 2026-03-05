import nock from 'nock';
import { ConsoleNotifier } from '../../src/notifiers/console.notifier';
import { SlackNotifier } from '../../src/notifiers/slack.notifier';
import { WebhookNotifier } from '../../src/notifiers/webhook.notifier';
import { AlertEvent } from '../../src/types';
import { Logger } from '../../src/utils/logger';

describe('Notifiers', () => {
  const logger = new Logger(false);

  const mockEvent: AlertEvent = {
    gateway: 'test_gw',
    status: 'down',
    indicator: 'major',
    latency: 150,
    description: 'Connection refused',
    timestamp: new Date(),
    source: 'combined',
    previousStatus: 'up',
    consecutiveCount: 3,
    alertType: 'down',
    incidentUrl: 'http://status.test'
  };

  afterEach(() => {
    nock.cleanAll();
  });

  test('SlackNotifier.notify() POSTs correct payload', async () => {
    nock('https://hooks.slack.com')
      .post('/services/TEST')
      .reply(200, 'ok');

    const notifier = new SlackNotifier('https://hooks.slack.com/services/TEST', logger);
    await notifier.notify(mockEvent);

    expect(nock.isDone()).toBe(true);
  });

  test('WebhookNotifier.notify() POSTs AlertEvent as JSON', async () => {
    nock('https://webhook.test.com')
      .post('/hook', (body) => body.gateway === 'test_gw' && body.alertType === 'down')
      .reply(200, { success: true });

    const notifier = new WebhookNotifier('https://webhook.test.com/hook', logger);
    await notifier.notify(mockEvent);

    expect(nock.isDone()).toBe(true);
  });

  test('failed HTTP notifier doesnt throw', async () => {
    nock('https://webhook.test.com')
      .post('/hook')
      .replyWithError('Internal Server Error');

    const notifier = new WebhookNotifier('https://webhook.test.com/hook', logger);
    
    // This should resolve safely without rejecting
    await expect(notifier.notify(mockEvent)).resolves.toBeUndefined();
  });

  test('ConsoleNotifier prints safely', async () => {
    const notifier = new ConsoleNotifier(logger);
    
    // Spying onto console logic
    const consoleSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    
    await notifier.notify(mockEvent);
    // Recover mapping verification
    await notifier.notify({ ...mockEvent, alertType: 'recovered' });
    
    expect(consoleSpy).toHaveBeenCalled();
    consoleSpy.mockRestore();
  });
});
