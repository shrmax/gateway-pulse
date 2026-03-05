import { GatewayMonitor } from '../src';
import { GatewayConfig } from '../src/types';

// Let's say we have an internal payment gateway or a less known one
const myCustomGateway: GatewayConfig = {
  name: 'my-gateway',
  pingUrl: 'https://api.my-gateway.local/health',
  statusPageUrl: 'https://status.my-gateway.local/api/v2/status.json', // Must follow Atlassian Statuspage format
  incidentUrl: 'https://status.my-gateway.local'
};

const monitor = new GatewayMonitor({
  gateways: ['stripe', myCustomGateway],
  interval: 15,
  debug: true // See more logs
});

monitor.on('down', (event) => {
  console.log(`[ALERT] Gateway ${event.gateway} went DOWN.`);
});

monitor.start();

// After a while, check the history of my-gateway
setTimeout(() => {
  const history = monitor.history('my-gateway');
  console.log(`\n--- History for my-gateway (${history.length} checks) ---`);
  history.forEach((check, i) => {
    console.log(`${i + 1}. Status: ${check.status}, Latency: ${check.latency}ms, Time: ${check.timestamp.toISOString()}`);
  });
  
  console.log('\nStopping monitor...');
  monitor.stop();
  process.exit(0);
}, 65000); // Wait just over 1 minute (4 checks)
