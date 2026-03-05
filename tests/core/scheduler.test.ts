import { Scheduler } from '../../src/core/scheduler';
import { BaseChecker } from '../../src/checkers/base.checker';
import { StateManager } from '../../src/core/state-manager';
import { RetryGuard } from '../../src/core/retry-guard';
import { GatewayEventEmitter } from '../../src/core/event-emitter';
import { Logger } from '../../src/utils/logger';
import { MonitorConfig, CheckResult, GatewayConfig } from '../../src/types';

class MockChecker extends BaseChecker {
  public mockResult!: CheckResult;
  protected get gatewayName(): string { return 'mock_gw'; }
  public async check(): Promise<CheckResult> { return this.mockResult; }
}

describe('Scheduler', () => {
  let scheduler: Scheduler;
  let checker: MockChecker;
  let stateManager: StateManager;
  let retryGuard: RetryGuard;
  let emitter: GatewayEventEmitter;
  let logger: Logger;

  const config: Required<MonitorConfig> = {
    gateways: ['mock_gw'],
    interval: 60, // 60 seconds
    timeout: 5000,
    failureThreshold: 3,
    recoveryThreshold: 2,
    debug: false,
    notify: {}
  };

  const getResult = (status: 'up' | 'down'): CheckResult => ({
    gateway: 'mock_gw',
    status,
    indicator: status === 'up' ? 'none' : 'major',
    latency: 100,
    description: 'test',
    timestamp: new Date(),
    source: 'ping'
  });

  beforeEach(() => {
    jest.useFakeTimers();
    
    checker = new MockChecker({ name: 'mock_gw', pingUrl: '' }, 5000);
    stateManager = new StateManager(5);
    retryGuard = new RetryGuard(3, 2);
    emitter = new GatewayEventEmitter();
    logger = new Logger(false);

    scheduler = new Scheduler([checker], stateManager, retryGuard, emitter, config, logger);
  });

  afterEach(() => {
    scheduler.stop();
    jest.useRealTimers();
    jest.clearAllMocks();
  });

  test('start() calls runOnce() immediately and sets interval', async () => {
    checker.mockResult = getResult('up');
    const spy = jest.spyOn(scheduler, 'runOnce');
    
    scheduler.start();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(scheduler.isRunning()).toBe(true);

    // Fast forward 60 seconds
    jest.advanceTimersByTime(60000);
    expect(spy).toHaveBeenCalledTimes(2);
  });

  test('stop() prevents further checks', () => {
    checker.mockResult = getResult('up');
    const spy = jest.spyOn(scheduler, 'runOnce');

    scheduler.start();
    expect(spy).toHaveBeenCalledTimes(1);

    scheduler.stop();
    expect(scheduler.isRunning()).toBe(false);

    jest.advanceTimersByTime(60000);
    expect(spy).toHaveBeenCalledTimes(1); // Should not have increased
  });

  test('down event fires after failureThreshold failures', async () => {
    const downHandler = jest.fn();
    emitter.on('down', downHandler);

    checker.mockResult = getResult('down');

    // 1st check
    await scheduler.runOnce();
    expect(downHandler).not.toHaveBeenCalled();

    // 2nd check
    await scheduler.runOnce();
    expect(downHandler).not.toHaveBeenCalled();

    // 3rd check (Threshold is 3)
    await scheduler.runOnce();
    expect(downHandler).toHaveBeenCalledTimes(1);
    expect(downHandler.mock.calls[0][0].gateway).toBe('mock_gw');
    expect(downHandler.mock.calls[0][0].alertType).toBe('down');
  });

  test('up event fires after recoveryThreshold successes', async () => {
    const upHandler = jest.fn();
    emitter.on('up', upHandler);

    // Initial state: Reach down threshold first (3 failures)
    checker.mockResult = getResult('down');
    await scheduler.runOnce();
    await scheduler.runOnce();
    await scheduler.runOnce();

    checker.mockResult = getResult('up');

    // 1st recovery check
    await scheduler.runOnce();
    expect(upHandler).not.toHaveBeenCalled();

    // 2nd recovery check (Threshold is 2)
    await scheduler.runOnce();
    expect(upHandler).toHaveBeenCalledTimes(1);
    expect(upHandler.mock.calls[0][0].gateway).toBe('mock_gw');
    expect(upHandler.mock.calls[0][0].alertType).toBe('recovered');
  });
});
