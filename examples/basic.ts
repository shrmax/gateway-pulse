import { GatewayMonitor } from '../src'; // In actual usage, this would be 'gateway-pulse'

// Basic monitor for Stripe and PayPal
const monitor = new GatewayMonitor({
  gateways: ['stripe', 'paypal'],
  interval: 10,   // Check every 10 seconds for demo purposes
  timeout: 5000,
  debug: false
});

// Listen for status changes
monitor.on('down', (event) => {
  console.log(`\n🔴 Application Alert: ${event.gateway} is DOWN!`);
});

monitor.on('degraded', (event) => {
  console.log(`\n🟡 Application Alert: ${event.gateway} is experiencing degraded performance.`);
});

monitor.on('up', (event) => {
  if (event.alertType === 'recovered') {
    console.log(`\n🟢 Application Alert: ${event.gateway} has recovered!`);
  }
});

monitor.on('error', (event) => {
  console.error(`\n❌ Internal Error checking ${event.gateway}: ${event.error.message}`);
});

monitor.start();

// Periodically print the status
const statusInterval = setInterval(() => {
  console.log('\n--- Current Status ---');
  const status = monitor.status();
  for (const [gateway, state] of Object.entries(status)) {
    console.log(`${gateway}: ${state.toUpperCase()}`);
  }
}, 30000); // Every 30 seconds

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nStopping monitor...');
  monitor.stop();
  clearInterval(statusInterval);
  process.exit(0);
});
