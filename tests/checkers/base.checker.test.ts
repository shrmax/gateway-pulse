import nock from 'nock';
import { BaseChecker } from '../../src/checkers/base.checker';
import { GatewayConfig, CheckResult } from '../../src/types';

class TestChecker extends BaseChecker {
  protected get gatewayName(): string {
    return 'test_gw';
  }
}

describe('BaseChecker', () => {
  const config: GatewayConfig = {
    name: 'test_gw',
    pingUrl: 'https://api.test.com/ping',
    statusPageUrl: 'https://status.test.com/api/v2/status.json'
  };

  let checker: TestChecker;

  beforeEach(() => {
    checker = new TestChecker(config, 1000);
  });

  afterEach(() => {
    nock.cleanAll();
  });

  test('check() returns up when both ok', async () => {
    nock('https://status.test.com')
      .get('/api/v2/status.json')
      .reply(200, { status: { indicator: 'none', description: 'All Systems Operational' } });

    nock('https://api.test.com')
      .head('/ping')
      .reply(200);

    const result = await checker.check();

    expect(result.status).toBe('up');
    expect(result.indicator).toBe('none');
    expect(result.gateway).toBe('test_gw');
    expect(result.source).toBe('combined');
  });

  test('check() returns down from statuspage major indicator', async () => {
    nock('https://status.test.com')
      .get('/api/v2/status.json')
      .reply(200, { status: { indicator: 'major', description: 'Partial Outage' } });

    nock('https://api.test.com')
      .head('/ping')
      .reply(200);

    const result = await checker.check();

    expect(result.status).toBe('down');
    expect(result.indicator).toBe('major');
    expect(result.source).toBe('combined');
  });

  test('check() returns degraded from statuspage minor indicator', async () => {
    nock('https://status.test.com')
      .get('/api/v2/status.json')
      .reply(200, { status: { indicator: 'minor', description: 'Degraded Performance' } });

    nock('https://api.test.com')
      .head('/ping')
      .reply(200);

    const result = await checker.check();

    expect(result.status).toBe('degraded');
    expect(result.indicator).toBe('minor');
    expect(result.source).toBe('combined');
  });

  test('check() returns down with source ping on network error', async () => {
    nock('https://status.test.com')
      .get('/api/v2/status.json')
      .reply(200, { status: { indicator: 'none' } });

    // Simulate a network failure on ping
    nock('https://api.test.com')
      .head('/ping')
      .replyWithError('Network error');
      
    nock('https://api.test.com')
      .get('/ping') // The fallback GET should also fail
      .replyWithError('Network error');

    const result = await checker.check();

    expect(result.status).toBe('down');
    expect(result.source).toBe('combined');
    expect(result.description).toMatch(/Network error/);
  });
});
