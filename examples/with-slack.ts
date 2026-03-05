import { GatewayMonitor } from '../src';

// Ensure you have this set in your environment variables
const slackWebhookUrl = process.env.SLACK_WEBHOOK_URL;
const customWebhookUrl = process.env.CUSTOM_WEBHOOK_URL;

if (!slackWebhookUrl || !customWebhookUrl) {
  console.warn('Set SLACK_WEBHOOK_URL and CUSTOM_WEBHOOK_URL environment variables to run this example completely.');
}

const monitor = new GatewayMonitor({
  gateways: ['stripe', 'razorpay'],
  interval: 30,
  notify: {
    slack: slackWebhookUrl ? slackWebhookUrl : undefined,
    webhook: customWebhookUrl ? customWebhookUrl : undefined,
  }
});

monitor.start();

console.log('Monitor started. Press Ctrl+C to exit.');

setInterval(() => {
  console.log('\n--- Monitor Summary ---');
  const summary = monitor.summary();
  console.log(`Total gateways: ${summary.total}`);
  console.log(`UP: ${summary.up}`);
  console.log(`DOWN: ${summary.down}`);
  console.log(`DEGRADED: ${summary.degraded}`);
  console.log(`UNKNOWN: ${summary.unknown}`);
}, 60000);

process.on('SIGINT', () => {
  monitor.stop();
  console.log('Monitor stopped.');
  process.exit(0);
});
