import { BaseChecker } from '../checkers/base.checker';
import { StateManager } from './state-manager';
import { RetryGuard } from './retry-guard';
import { GatewayEventEmitter } from './event-emitter';
import { MonitorConfig, AlertEvent } from '../types';
import { Logger } from '../utils/logger';

export class Scheduler {
  private timer: NodeJS.Timeout | null = null;
  
  // We use Partial & Required logic to permit safe default assumptions later, 
  // but explicitly we operate under a fully composed monitor config here.
  constructor(
    private checkers: BaseChecker[],
    private stateManager: StateManager,
    private retryGuard: RetryGuard,
    private emitter: GatewayEventEmitter,
    private config: Required<MonitorConfig>,
    private logger: Logger
  ) {}

  public start(): void {
    if (this.isRunning()) {
      this.logger.warn('Scheduler is already active. Ignoring start request.');
      return;
    }

    this.logger.info(`Starting gateway-pulse scheduler with interval limit set to ${this.config.interval}s`);

    // Execute immediately 
    this.runOnce().catch(err => {
      this.logger.error('Unexpected unhandled rejection during start sequence: ', err);
    });

    // Schedule intervals translating seconds to milliseconds
    this.timer = setInterval(() => {
      this.runOnce().catch(err => {
        this.logger.error('Unexpected unhandled rejection within interval loop: ', err);
      });
    }, this.config.interval * 1000);
  }

  public stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
      this.logger.info('Gateway-pulse scheduler effectively stopped.');
    }
  }

  public isRunning(): boolean {
    return this.timer !== null;
  }

  public async runOnce(): Promise<void> {
    this.logger.debug(`Executing polling cycle against ${this.checkers.length} endpoints...`);

    const checks = this.checkers.map(async (checker) => {
      // Internal execution wrap to prevent single checker from causing Promise.allSettled crash
      const gatewayName = (checker as any).gatewayName || 'unknown';
      try {
        const result = await checker.check();
        
        // Disperse native health check payload
        this.emitter.emit('check', result);
        this.retryGuard.record(result.gateway, result);
        
        const gateway = result.gateway;
        const currentState = this.stateManager.getState(gateway);
        
        if (this.retryGuard.shouldAlert(gateway)) {
           // We alert due to recurring degraded/down conditions exceeding failure thresholds
           const finalStatus = result.status; // Safe to inherit since shouldAlert verifies state isn't already 'down'
           
           this.stateManager.setState(gateway, finalStatus, result);
           this.retryGuard.updateCurrentStatus(gateway, finalStatus);
           
           const alertEvent: AlertEvent = {
             ...result,
             previousStatus: currentState.current,
             consecutiveCount: this.retryGuard.getState(gateway).consecutiveFailures,
             alertType: finalStatus === 'down' ? 'down' : 'degraded',
           };

           if (alertEvent.alertType === 'down') {
             this.emitter.emit('down', alertEvent);
           } else {
             this.emitter.emit('degraded', alertEvent);
           }
           this.retryGuard.reset(gateway);

        } else if (this.retryGuard.shouldRecover(gateway)) {
           // Gateway has met recovery success threshold limitations.
           this.stateManager.setState(gateway, 'up', result);
           this.retryGuard.updateCurrentStatus(gateway, 'up');
           
           const alertEvent: AlertEvent = {
              ...result,
              previousStatus: currentState.current,
              consecutiveCount: this.retryGuard.getState(gateway).consecutiveSuccesses,
              alertType: 'recovered'
           };

           this.emitter.emit('up', alertEvent);
           this.retryGuard.reset(gateway);

        } else {
           // Standard check where nothing significant changes
           let newStatus = currentState.current;
           if (currentState.current === 'unknown' && result.status === 'up') {
             newStatus = 'up'; // Auto-resolve initial healthy state safely without thresholds
           }
           this.stateManager.setState(gateway, newStatus, result);
           this.retryGuard.updateCurrentStatus(gateway, newStatus);
        }

      } catch (error) {
        this.logger.error(`An underlying critical validation error occurred parsing checker config: ${gatewayName}:`, error);
        this.emitter.emit('error', { gateway: gatewayName, error: error instanceof Error ? error : new Error(String(error)) });
      }
    });

    await Promise.allSettled(checks);
  }
}
