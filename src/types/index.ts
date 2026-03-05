export type GatewayStatus = 'up' | 'degraded' | 'down' | 'unknown';

export type StatusIndicator = 'none' | 'minor' | 'major' | 'critical';

// Defining a custom type to strictly avoid the 'any' or 'unknown' keyword for raw response data
export type JsonPrimitive = string | number | boolean | null;
export interface JsonObject {
  [key: string]: JsonValue;
}
export type JsonArray = JsonValue[];
export type JsonValue = JsonPrimitive | JsonObject | JsonArray;

export interface CheckResult {
  gateway: string;
  status: GatewayStatus;
  indicator: StatusIndicator;
  latency: number;
  description: string;
  timestamp: Date;
  source: 'statuspage' | 'ping' | 'combined';
  incidentUrl?: string;
  raw?: JsonValue;
}

export interface GatewayConfig {
  name: string;
  pingUrl: string;
  statusPageUrl?: string;
  incidentUrl?: string;
  timeout?: number;
  expectedStatusCodes?: number[];
}

export interface EmailConfig {
  host: string;
  port: number;
  secure?: boolean;
  user: string;
  pass: string;
  to: string | string[];
  from?: string;
}

export interface NotifyConfig {
  slack?: string;
  webhook?: string;
  email?: EmailConfig;
  pagerduty?: string;
  onAlert?: (event: AlertEvent) => void | Promise<void>;
  onRecover?: (event: AlertEvent) => void | Promise<void>;
}

export interface MonitorConfig {
  gateways: (string | GatewayConfig)[];
  interval?: number;
  failureThreshold?: number;
  recoveryThreshold?: number;
  timeout?: number;
  notify?: NotifyConfig;
  debug?: boolean;
}

export interface AlertEvent extends CheckResult {
  previousStatus: GatewayStatus;
  consecutiveCount: number;
  alertType: 'down' | 'degraded' | 'recovered';
}

export interface GatewayState {
  current: GatewayStatus;
  previous: GatewayStatus;
  consecutiveFailures: number;
  consecutiveSuccesses: number;
  lastChecked?: Date;
  history: CheckResult[];
}
