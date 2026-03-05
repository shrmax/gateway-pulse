import { GatewayState, CheckResult, GatewayStatus } from '../types';

export class StateManager {
  private states = new Map<string, GatewayState>();

  constructor(private historySize: number) {}

  public getState(gateway: string): GatewayState {
    if (!this.states.has(gateway)) {
      this.states.set(gateway, {
        current: 'unknown',
        previous: 'unknown',
        consecutiveFailures: 0,
        consecutiveSuccesses: 0,
        history: [],
      });
    }
    return this.states.get(gateway)!;
  }

  public setState(gateway: string, newState: GatewayStatus, result: CheckResult): boolean {
    const state = this.getState(gateway);
    const hasChanged = state.current !== newState;

    if (hasChanged) {
      state.previous = state.current;
      state.current = newState;
    }

    state.lastChecked = result.timestamp;
    
    // Add to history and enforce cap
    state.history.push(result);
    if (state.history.length > this.historySize) {
      state.history = state.history.slice(-this.historySize);
    }

    return hasChanged;
  }

  public getAll(): Record<string, GatewayStatus> {
    const result: Record<string, GatewayStatus> = {};
    for (const [gateway, state] of this.states.entries()) {
      result[gateway] = state.current;
    }
    return result;
  }

  public getHistory(gateway: string): CheckResult[] {
    const state = this.states.get(gateway);
    return state ? [...state.history] : [];
  }

  public getSummary(): { total: number; up: number; down: number; degraded: number; unknown: number } {
    const summary = { total: 0, up: 0, down: 0, degraded: 0, unknown: 0 };
    
    for (const state of this.states.values()) {
      summary.total++;
      if (state.current === 'up') summary.up++;
      else if (state.current === 'down') summary.down++;
      else if (state.current === 'degraded') summary.degraded++;
      else if (state.current === 'unknown') summary.unknown++;
    }
    
    return summary;
  }
}
