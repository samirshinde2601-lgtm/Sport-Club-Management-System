import { API_BASE_URL, API_TIMEOUT_MS, ENABLE_SEED_DATA } from '../config/api.js';

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'API_ERROR', details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiRequest(path, { method = 'GET', body, token, headers = {}, signal } = {}) {
  if (ENABLE_SEED_DATA) {
    throw new ApiError('API requests are disabled while VITE_ENABLE_SEED_DATA=true.', { code: 'SEED_MODE' });
  }
  if (!API_BASE_URL) {
    throw new ApiError('Set VITE_API_BASE_URL to your deployed backend URL before turning seed data off.', { code: 'CONFIGURATION_ERROR' });
  }

  const controller = new AbortController();
  let timedOut = false;
  const timeoutId = setTimeout(() => { timedOut = true; controller.abort(); }, API_TIMEOUT_MS);
  const abortFromCaller = () => controller.abort();
  signal?.addEventListener('abort', abortFromCaller, { once: true });

  const requestHeaders = new Headers(headers);
  requestHeaders.set('Accept', 'application/json');
  if (token) requestHeaders.set('Authorization', `Bearer ${token}`);

  let payload = body;
  if (body !== undefined && !(body instanceof FormData) && typeof body !== 'string') {
    requestHeaders.set('Content-Type', 'application/json');
    payload = JSON.stringify(body);
  } else if (typeof body === 'string') {
    requestHeaders.set('Content-Type', 'application/json');
  }

  try {
    const response = await fetch(`${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`, {
      method,
      headers: requestHeaders,
      body: payload,
      signal: controller.signal,
    });
    const contentType = response.headers.get('content-type') || '';
    const responseBody = response.status === 204
      ? null
      : contentType.includes('application/json')
        ? await response.json().catch(() => null)
        : await response.text().catch(() => '');

    if (!response.ok) {
      const message = responseBody?.message || responseBody?.error || responseBody?.detail || `The request failed (${response.status}).`;
      throw new ApiError(message, { status: response.status, code: 'HTTP_ERROR', details: responseBody });
    }
    return responseBody;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (timedOut) throw new ApiError('The server took too long to respond. Please try again.', { code: 'TIMEOUT' });
    if (error?.name === 'AbortError') throw new ApiError('The request was cancelled.', { code: 'ABORTED' });
    if (error instanceof TypeError) throw new ApiError('Could not reach the service. Check the API address, network, and CORS settings.', { code: 'NETWORK_ERROR' });
    throw new ApiError('Something went wrong while contacting the service.', { code: 'UNKNOWN_ERROR' });
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', abortFromCaller);
  }
}
