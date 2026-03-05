import { AlertEvent } from '../types';

export abstract class BaseNotifier {
  public abstract readonly name: string;

  public abstract notify(event: AlertEvent): Promise<void>;

  protected formatMessage(event: AlertEvent): string {
    const isRecovered = event.alertType === 'recovered';
    const statusEmoji = isRecovered ? '✅' : '🚨';
    const stateStr = isRecovered ? 'RECOVERED' : event.alertType.toUpperCase();
    
    // Distinguish between sequential checks dropping or establishing health
    const tailStr = isRecovered 
      ? `after ${event.consecutiveCount} failures` 
      : `— ${event.description} (latency: ${event.latency}ms)`;

    return `${statusEmoji} [${event.gateway}] is ${stateStr} ${tailStr}`;
  }
}
