import { EventEmitter } from 'events';
import { CheckResult, AlertEvent } from '../types';

export interface GatewayEventEmitter {
  on(event: 'check', listener: (payload: CheckResult) => void): this;
  on(event: 'down', listener: (payload: AlertEvent) => void): this;
  on(event: 'degraded', listener: (payload: AlertEvent) => void): this;
  on(event: 'up', listener: (payload: AlertEvent) => void): this;
  on(event: 'error', listener: (payload: { gateway: string; error: Error }) => void): this;

  emit(event: 'check', payload: CheckResult): boolean;
  emit(event: 'down', payload: AlertEvent): boolean;
  emit(event: 'degraded', payload: AlertEvent): boolean;
  emit(event: 'up', payload: AlertEvent): boolean;
  emit(event: 'error', payload: { gateway: string; error: Error }): boolean;
}

export class GatewayEventEmitter extends EventEmitter {}
