import { MonitorConfig } from '../types';
import { KNOWN_GATEWAYS } from '../config/gateways.config';

/**
 * Validates a MonitorConfig schema and records a log of exceptions array.
 */
export function validateConfig(config: MonitorConfig): string[] {
  const errors: string[] = [];

  // gateways array is not empty
  if (!config.gateways || config.gateways.length === 0) {
    errors.push('The "gateways" array must not be empty.');
  } else {
    // each string gateway name exists in KNOWN_GATEWAYS
    for (const gw of config.gateways) {
      if (typeof gw === 'string') {
        const lowerGw = gw.toLowerCase();
        if (!KNOWN_GATEWAYS[lowerGw]) {
          errors.push(`Gateway reference "${gw}" is not an officially supported KNOWN_GATEWAYS reference.`);
        }
      } else if (gw && typeof gw === 'object') {
        if (!gw.pingUrl) {
          errors.push(`Custom gateway payload must configure a valid "pingUrl" parameter.`);
        }
      }
    }
  }

  // interval is > 0
  if (config.interval !== undefined && config.interval <= 0) {
    errors.push('Interval configuration limit invalid. Must be > 0 seconds.');
  }

  // failureThreshold is >= 1
  if (config.failureThreshold !== undefined && config.failureThreshold < 1) {
    errors.push('Failure threshold parameter requires a minimum integer of >= 1.');
  }

  // if email notify, required fields are present
  if (config.notify?.email) {
    const ec = config.notify.email;
    if (!ec.host) errors.push('Missing email property parameter configuration: "host"');
    if (!ec.port) errors.push('Missing email property parameter configuration: "port"');
    if (!ec.user) errors.push('Missing email property parameter configuration: "user"');
    if (!ec.pass) errors.push('Missing email property parameter configuration: "pass"');
    if (!ec.to) errors.push('Missing email property parameter configuration: "to"');
  }

  return errors;
}
