    import { EventEmitter } from 'events';
import { MonitorConfig, GatewayStatus, CheckResult, AlertEvent } from './types';
import { DEFAULT_CONFIG } from './config/defaults.config';
import { Logger } from './utils/logger';
import { validateConfig } from './utils/validator';
import { createChecker } from './checkers';
import { RetryGuard } from './core/retry-guard';
import { StateManager } from './core/state-manager';
import { GatewayEventEmitter } from './core/event-emitter';
import { Scheduler } from './core/scheduler';
import { createNotifiers, BaseNotifier } from './notifiers';

// Define explicit overload typings on standard NodeJS EventEmitter supporting chaining mechanics
export interface GatewayMonitor {
  on(event: 'check', listener: (payload: CheckResult) => void): this;
  on(event: 'down', listener: (payload: AlertEvent) => void): this;
  on(event: 'degraded', listener: (payload: AlertEvent) => void): this;
  on(event: 'up', listener: (payload: AlertEvent) => void): this;
  on(event: 'error', listener: (payload: { gateway: string; error: Error }) => void): this;
}

/**
 * gateway-pulse - Main Entry Point for Gateway Monitor Class.
 * 
 * @example
 * const { GatewayMonitor } = require('gateway-pulse');
 * 
 * const monitor = new GatewayMonitor({
 *   gateways: ['stripe', 'paypal'],
 *   interval: 60, // Check every 60 seconds
 *   notify: {
 *     slack: 'https://hooks.slack.com/services/T000.../B000.../XXXX'
 *   }
 * });
 * 
 * monitor.on('down', (event) => console.log('Handling down alert...'));
 * monitor.start();
 */
export class GatewayMonitor extends EventEmitter {
  private config: Required<MonitorConfig>;
  private logger: Logger;
  private stateManager: StateManager;
  private retryGuard: RetryGuard;
  private internalEmitter: GatewayEventEmitter;
  private scheduler: Scheduler;
  private notifiers: BaseNotifier[];

  constructor(config: MonitorConfig) {
    super();

    // Configuration validations returning descriptive exceptions
    const errors = validateConfig(config);
    if (errors.length > 0) {
      throw new Error(`Monitor configuration validation securely rejected following discrepancies:\n- ${errors.join('\n- ')}`);
    }

    // Merge configurations securely mapping defaults securely ensuring proper Required schema resolution inside runtime execution
    this.config = {
      gateways: config.gateways,
      interval: config.interval ?? DEFAULT_CONFIG.interval,
      failureThreshold: config.failureThreshold ?? DEFAULT_CONFIG.failureThreshold,
      recoveryThreshold: config.recoveryThreshold ?? DEFAULT_CONFIG.recoveryThreshold,
      timeout: config.timeout ?? DEFAULT_CONFIG.timeout,
      debug: config.debug ?? DEFAULT_CONFIG.debug,
      notify: config.notify ?? {}
    };

    // Instantiate logging module dynamically interpreting defined debug limits
    this.logger = new Logger(this.config.debug);

    // Bootstrapped configurations orchestrating generic check interactions 
    const checkers = this.config.gateways.map(gw => createChecker(gw, this.config.timeout));
    
    this.stateManager = new StateManager(DEFAULT_CONFIG.historySize);
    this.retryGuard = new RetryGuard(this.config.failureThreshold, this.config.recoveryThreshold);
    this.internalEmitter = new GatewayEventEmitter();
    this.notifiers = createNotifiers(this.config.notify, this.logger);

    // Coordinate mapping resolving sequence into executable iterations inside generic polling runtime
    this.scheduler = new Scheduler(
      checkers,
      this.stateManager,
      this.retryGuard,
      this.internalEmitter,
      this.config,
      this.logger
    );

    // Forward internal dispatchers cleanly without double emittance cycles
    this._attachEventBindings();
  }

  private _attachEventBindings(): void {
    // Pipe all internal state transitions up strictly onto public dispatch boundaries
    const passThroughEvent = (evt: 'check' | 'down' | 'degraded' | 'up' | 'error') => {
       this.internalEmitter.on(evt as any, (payload: any) => this.emit(evt, payload));
    }

    passThroughEvent('check');
    passThroughEvent('down');
    passThroughEvent('degraded');
    passThroughEvent('up');
    passThroughEvent('error');

    // Notify logic orchestrators natively resolving callback assignments
    const notifyAll = (event: AlertEvent) => {
      Promise.allSettled(this.notifiers.map(notifier => notifier.notify(event)))
        .catch(err => this.logger.error(`A systemic parallel dispatch handler failed: `, err));

      if (this.config.notify?.onAlert && event.alertType !== 'recovered') {
        try { this.config.notify.onAlert(event); } catch (e) { this.logger.error('Callback onAlert execution failed', e) }
      }
      
      if (this.config.notify?.onRecover && event.alertType === 'recovered') {
        try { this.config.notify.onRecover(event); } catch (e) { this.logger.error('Callback onRecover execution failed', e) }
      }
    };

    this.internalEmitter.on('down', notifyAll);
    this.internalEmitter.on('degraded', notifyAll);
    this.internalEmitter.on('up', notifyAll);
  }

  // --- Public APIs chaining mechanisms logic integrations 

  public start(): this {
    this.scheduler.start();
    return this;
  }

  public stop(): this {
    this.scheduler.stop();
    return this;
  }

  public isRunning(): boolean {
    return this.scheduler.isRunning();
  }

  public status(): Record<string, GatewayStatus> {
    return this.stateManager.getAll();
  }

  public history(gateway: string): CheckResult[] {
    return this.stateManager.getHistory(gateway);
  }

  public summary(): { total: number; up: number; down: number; degraded: number; unknown: number } {
    return this.stateManager.getSummary();
  }

  public async checkNow(): Promise<void> {
    this.logger.info('Manually triggering immediate monitoring interval loop.');
    await this.scheduler.runOnce();
  }
}

export default GatewayMonitor;
export * from './types';
