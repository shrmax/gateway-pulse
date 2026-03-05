import axios, { AxiosError } from 'axios';

export interface PingResult {
  ok: boolean;
  statusCode: number;
  latency: number;
  error?: string;
}

/**
 * Pings a given URL and returns the latency and status code.
 * Reverts to a GET request if the initial HEAD request fails.
 * Considers 2xx, 3xx, 401, and 403 status codes as 'ok: true' indicative of server health.
 */
export async function ping(url: string, timeout: number): Promise<PingResult> {
  const start = Date.now();
  
  try {
    const response = await axios.head(url, { timeout });
    const latency = Date.now() - start;
    const statusCode = response.status;
    
    // Server is responding appropriately, even if forbidden
    const ok = (statusCode >= 200 && statusCode < 400) || statusCode === 401 || statusCode === 403;
    
    return { ok, statusCode, latency };
  } catch (error) {
    // If the HEAD request failed because of an unsupported method, try a GET request instead
    if (axios.isAxiosError(error) && (error.response?.status === 405 || error.response?.status === 403)) {
      const startGet = Date.now();
      try {
        const response = await axios.get(url, { timeout });
        const latency = Date.now() - startGet;
        const statusCode = response.status;
        
        const ok = (statusCode >= 200 && statusCode < 400) || statusCode === 401 || statusCode === 403;
        
        return { ok, statusCode, latency };
      } catch (getFallbackError) {
        const fallBackLatency = Date.now() - startGet;
        return _handlePingError(getFallbackError, fallBackLatency);
      }
    }
    
    const latency = Date.now() - start;
    return _handlePingError(error, latency);
  }
}

/**
 * Fetches JSON payload from a fully-qualified domain.
 * Nullifies unaccepted parameters dynamically.
 */
export async function fetchJSON<T>(url: string, timeout: number): Promise<T | null> {
  try {
    const response = await axios.get<T>(url, { timeout });
    return response.data;
  } catch (error) {
    return null;
  }
}

function _handlePingError(error: unknown, latency: number): PingResult {
  if (axios.isAxiosError(error)) {
    // Check if the server responded with an error status
    if (error.response) {
      const statusCode = error.response.status;
      const ok = statusCode === 401 || statusCode === 403;
      return { ok, statusCode, latency, error: error.message };
    }
  }

  return { ok: false, statusCode: 0, latency, error: error instanceof Error ? error.message : String(error) };
}
