import { StateManager } from '../../src/core/state-manager';
import { CheckResult } from '../../src/types';

describe('StateManager', () => {
  let manager: StateManager;

  const mockResult = (status: 'up' | 'down' | 'degraded', latency = 100): CheckResult => ({
    gateway: 'test_gateway',
    status,
    indicator: status === 'up' ? 'none' : 'major',
    latency,
    description: 'test',
    timestamp: new Date(),
    source: 'combined'
  });

  beforeEach(() => {
    manager = new StateManager(3); // Cap history at 3
  });

  test('getState returns unknown for new gateway', () => {
    const state = manager.getState('new_gateway');
    expect(state.current).toBe('unknown');
    expect(state.history).toHaveLength(0);
  });

  test('setState returns true only on status change', () => {
    // Initial change from 'unknown' to 'up'
    const changed1 = manager.setState('test_gateway', 'up', mockResult('up'));
    expect(changed1).toBe(true);

    // No change 'up' to 'up'
    const changed2 = manager.setState('test_gateway', 'up', mockResult('up'));
    expect(changed2).toBe(false);

    // Change 'up' to 'down'
    const changed3 = manager.setState('test_gateway', 'down', mockResult('down'));
    expect(changed3).toBe(true);
  });

  test('history is capped at historySize', () => {
    manager.setState('test_gateway', 'up', mockResult('up', 10));
    manager.setState('test_gateway', 'up', mockResult('up', 20));
    manager.setState('test_gateway', 'up', mockResult('up', 30));
    
    // This 4th one should bump the 1st one out
    manager.setState('test_gateway', 'down', mockResult('down', 40));

    const history = manager.getHistory('test_gateway');
    expect(history).toHaveLength(3);
    expect(history[0].latency).toBe(20);
    expect(history[2].latency).toBe(40);
  });

  test('getSummary counts correctly', () => {
    manager.setState('gw1', 'up', mockResult('up'));
    manager.setState('gw2', 'down', mockResult('down'));
    manager.setState('gw3', 'degraded', { ...mockResult('degraded'), gateway: 'gw3' });
    
    // gw4 is accessed but not set, so it's 'unknown'
    manager.getState('gw4');

    const summary = manager.getSummary();
    expect(summary.total).toBe(4);
    expect(summary.up).toBe(1);
    expect(summary.down).toBe(1);
    expect(summary.degraded).toBe(1);
    expect(summary.unknown).toBe(1);
  });
});
