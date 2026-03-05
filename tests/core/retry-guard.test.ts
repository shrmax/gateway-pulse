import { RetryGuard } from '../../src/core/retry-guard';
import { CheckResult } from '../../src/types';

describe('RetryGuard', () => {
  let guard: RetryGuard;

  const mockResult = (status: 'up' | 'down' | 'degraded'): CheckResult => ({
    gateway: 'test_gateway',
    status,
    indicator: status === 'up' ? 'none' : 'major',
    latency: 100,
    description: 'test',
    timestamp: new Date(),
    source: 'combined'
  });

  beforeEach(() => {
    guard = new RetryGuard(3, 2); // 3 failures to alert, 2 successes to recover
  });

  test('shouldAlert returns false below threshold', () => {
    guard.record('test_gateway', mockResult('down'));
    expect(guard.shouldAlert('test_gateway')).toBe(false);

    guard.record('test_gateway', mockResult('down'));
    expect(guard.shouldAlert('test_gateway')).toBe(false);
  });

  test('shouldAlert returns true at exact threshold', () => {
    guard.record('test_gateway', mockResult('down'));
    guard.record('test_gateway', mockResult('down'));
    guard.record('test_gateway', mockResult('down'));
    
    expect(guard.shouldAlert('test_gateway')).toBe(true);
  });

  test('shouldAlert returns false if already down', () => {
    guard.updateCurrentStatus('test_gateway', 'down');
    
    guard.record('test_gateway', mockResult('down'));
    guard.record('test_gateway', mockResult('down'));
    guard.record('test_gateway', mockResult('down'));
    
    expect(guard.shouldAlert('test_gateway')).toBe(false);
  });

  test('shouldRecover works correctly', () => {
    guard.updateCurrentStatus('test_gateway', 'down');
    
    guard.record('test_gateway', mockResult('up'));
    expect(guard.shouldRecover('test_gateway')).toBe(false);

    guard.record('test_gateway', mockResult('up'));
    expect(guard.shouldRecover('test_gateway')).toBe(true);
  });

  test('reset() clears counters', () => {
    guard.record('test_gateway', mockResult('down'));
    guard.record('test_gateway', mockResult('down'));
    
    guard.reset('test_gateway');
    guard.record('test_gateway', mockResult('down'));
    
    expect(guard.shouldAlert('test_gateway')).toBe(false);
  });
});
