import { GatewayConfig, CheckResult, GatewayStatus, StatusIndicator, JsonObject } from '../types';
import { ping, fetchJSON } from '../utils/http';

export abstract class BaseChecker {
  constructor(protected config: GatewayConfig, protected timeout: number) {}

  protected abstract get gatewayName(): string;

  protected async checkStatusPage(): Promise<Partial<CheckResult>> {
    if (!this.config.statusPageUrl) {
      return {};
    }

    try {
      const data = await fetchJSON<JsonObject>(this.config.statusPageUrl, this.timeout);
      if (!data) return {};

      return this.parseStatusPage(data);
    } catch (e) {
      return {};
    }
  }

  protected parseStatusPage(data: JsonObject): Partial<CheckResult> {
    const statusData = data?.status as JsonObject | undefined;
    if (statusData?.indicator) {
      const indicatorStr = String(statusData.indicator).toLowerCase();
      const description = statusData.description ? String(statusData.description) : 'No description provided';
      let status: GatewayStatus = 'unknown';

      switch(indicatorStr) {
        case 'none':
          status = 'up';
          break;
        case 'minor':
          status = 'degraded';
          break;
        case 'major':
        case 'critical':
          status = 'down';
          break;
      }

      return {
        status,
        indicator: indicatorStr as StatusIndicator,
        description,
        source: 'statuspage',
        raw: data
      };
    }
    return { raw: data };
  }

  protected async checkPing(): Promise<Partial<CheckResult>> {
    const { ok, latency, statusCode, error } = await ping(this.config.pingUrl, this.timeout);
    let status: GatewayStatus = 'unknown';
    let indicator: StatusIndicator = 'none';

    if (ok) {
      status = latency < 1000 ? 'up' : 'degraded';
      indicator = latency < 1000 ? 'none' : 'minor';
    } else {
      status = 'down';
      indicator = 'critical';
    }

    return {
      status,
      indicator,
      latency,
      source: 'ping',
      description: error ? `Ping failed: ${error}` : `HTTP ${statusCode} (${latency}ms)`
    };
  }

  public async check(): Promise<CheckResult> {
    const [statusPageResult, pingResult] = await Promise.allSettled([
      this.checkStatusPage(),
      this.checkPing()
    ]);

    const spData = statusPageResult.status === 'fulfilled' ? statusPageResult.value : {};
    const pData = pingResult.status === 'fulfilled' ? pingResult.value : { 
      status: 'down', 
      indicator: 'critical', 
      source: 'ping', 
      latency: 0, 
      description: 'Ping check rejected' 
    } as Partial<CheckResult>;

    let finalStatus: GatewayStatus = 'unknown';
    let finalIndicator: StatusIndicator = 'none';
    let finalSource: 'statuspage' | 'ping' | 'combined' = 'ping';
    
    const spStatus = spData.status;
    const pStatus = pData.status;

    if (spStatus === 'down' || pStatus === 'down') {
      finalStatus = 'down';
      finalIndicator = 'critical';
    } else if (spStatus === 'degraded' || pStatus === 'degraded') {
      finalStatus = 'degraded';
      finalIndicator = 'minor';
    } else if (spStatus === 'up' || pStatus === 'up') {
      finalStatus = 'up';
      finalIndicator = 'none';
    }
    
    if (spData.status && pData.status) {
      finalSource = 'combined';
    } else if (spData.status) {
      finalSource = 'statuspage';
    }

    if (spData.indicator && finalStatus === spData.status) {
       finalIndicator = spData.indicator;
    }

    return {
      gateway: this.gatewayName,
      status: finalStatus,
      indicator: finalIndicator,
      latency: pData.latency ?? spData.latency ?? 0,
      description: spData.description && spStatus !== 'up' ? spData.description : (pData.description ?? spData.description ?? 'Unknown status'),
      timestamp: new Date(),
      source: finalSource,
      incidentUrl: this.config.incidentUrl,
      raw: spData.raw
    };
  }
}
