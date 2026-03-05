import { GatewayState, CheckResult, GatewayStatus } from '../types';

export class RetryGuard {
  private states = new Map<string, GatewayState>();

  constructor(
    private failureThreshold: number,
    private recoveryThreshold: number
  ) {}

  private initGateway(gateway: string): void {
    if (!this.states.has(gateway)) {
      this.states.set(gateway, {
        current: 'unknown',
        previous: 'unknown',
        consecutiveFailures: 0,
        consecutiveSuccesses: 0,
        history: [],
      });
    }
  }

  public record(gateway: string, result: CheckResult): void {
    this.initGateway(gateway);
    const state = this.states.get(gateway)!;

    if (result.status === 'down' || result.status === 'degraded') {
      state.consecutiveFailures += 1;
      state.consecutiveSuccesses = 0;
    } else if (result.status === 'up') {
      state.consecutiveSuccesses += 1;
      state.consecutiveFailures = 0;
    }

    state.lastChecked = result.timestamp;
  }

  public shouldAlert(gateway: string): boolean {
    const state = this.states.get(gateway);
    if (!state) return false;

    return (
      state.consecutiveFailures >= this.failureThreshold &&
      state.current !== 'down' // don't alert if already marked down
    );
  }

  public shouldRecover(gateway: string): boolean {
    const state = this.states.get(gateway);
    if (!state) return false;

    return (
      state.consecutiveSuccesses >= this.recoveryThreshold &&
      (state.current === 'down' || state.current === 'degraded')
    );
  }

  public getState(gateway: string): GatewayState {
    this.initGateway(gateway);
    return this.states.get(gateway)!;
  }

  public reset(gateway: string): void {
    const state = this.states.get(gateway);
    if (state) {
      state.consecutiveFailures = 0;
      state.consecutiveSuccesses = 0;
    }
  }

  // Helper function to keep states current when StateManager updates the actual status
  public updateCurrentStatus(gateway: string, status: GatewayStatus): void {
    const state = this.getState(gateway);
    state.previous = state.current;
    state.current = status;
  }
}
