/**
 * =============================================================================
 * 🌐 CENTRALIZED AXIOS API CLIENT — JWT REFRESH INTERCEPTOR + OBSERVABILITY
 * =============================================================================
 * - Auto-attaches Bearer JWT token to every request
 * - Silently refreshes expired access tokens via /api/token/refresh/
 * - Queues concurrent requests during token refresh
 * - Adds X-Request-ID correlation header for end-to-end tracing
 * - Retries on 5xx network failures (max 2 attempts)
 * - Dispatches 'auth_logout' event on unrecoverable 401
 * =============================================================================
 */

import axios from 'axios';

// ── Constants ──────────────────────────────────────────────────────────────────
const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';
const MAX_RETRIES = 2;
const IS_DEV = import.meta.env.VITE_APP_ENV !== 'production';

// Canonical localStorage keys — NEVER use camelCase 'accessToken'
const TOKEN_KEYS = {
  ACCESS: 'access_token',
  REFRESH: 'refresh_token',
  LEGACY: 'token',       // kept for backward compatibility
};

// ── Utility: UUID v4 for request correlation ───────────────────────────────────
const generateRequestId = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });

// ── Utility: Structured dev logger ────────────────────────────────────────────
const log = {
  info:  (msg, data) => IS_DEV && console.info(`%c[SFT API] ${msg}`, 'color:#38bdf8', data ?? ''),
  warn:  (msg, data) => IS_DEV && console.warn(`%c[SFT API] ${msg}`, 'color:#fb923c', data ?? ''),
  error: (msg, data) => console.error(`%c[SFT API] ${msg}`, 'color:#f87171', data ?? ''),
};

// ── Axios Instance ─────────────────────────────────────────────────────────────
const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

// ── Request Interceptor ────────────────────────────────────────────────────────
apiClient.interceptors.request.use(
  (config) => {
    // Attach JWT token
    const token =
      localStorage.getItem(TOKEN_KEYS.ACCESS) ||
      localStorage.getItem(TOKEN_KEYS.LEGACY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Attach correlation ID for distributed tracing
    const requestId = generateRequestId();
    config.headers['X-Request-ID'] = requestId;
    config._requestId = requestId;
    config._retryCount = config._retryCount ?? 0;

    log.info(`→ ${config.method?.toUpperCase()} ${config.url}`, { requestId });
    return config;
  },
  (error) => {
    log.error('Request setup failed', error);
    return Promise.reject(error);
  }
);

// ── JWT Refresh State ──────────────────────────────────────────────────────────
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) =>
    error ? prom.reject(error) : prom.resolve(token)
  );
  failedQueue = [];
};

const forceLogout = () => {
  Object.values(TOKEN_KEYS).forEach((key) => localStorage.removeItem(key));
  localStorage.removeItem('user');
  window.dispatchEvent(new Event('auth_logout'));
};

// ── Response Interceptor ───────────────────────────────────────────────────────
apiClient.interceptors.response.use(
  (response) => {
    log.info(
      `← ${response.status} ${response.config.method?.toUpperCase()} ${response.config.url}`,
      { requestId: response.config._requestId }
    );
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;

    log.warn(
      `← ${status ?? 'NET_ERR'} ${originalRequest?.method?.toUpperCase()} ${originalRequest?.url}`,
      { requestId: originalRequest?._requestId, message: error.message }
    );

    // ── 5xx Retry Logic (not for auth or refresh endpoints) ───────────────────
    const isAuthEndpoint =
      originalRequest?.url?.includes('/token/') ||
      originalRequest?.url?.includes('/signup/');

    if (
      !isAuthEndpoint &&
      (!status || status >= 500) &&
      originalRequest._retryCount < MAX_RETRIES
    ) {
      originalRequest._retryCount += 1;
      const delay = 1000 * originalRequest._retryCount; // 1s, 2s
      log.warn(`Retrying request (attempt ${originalRequest._retryCount})`, {
        url: originalRequest.url,
        delay,
      });
      await new Promise((res) => setTimeout(res, delay));
      return apiClient(originalRequest);
    }

    // ── 401 JWT Refresh Flow ───────────────────────────────────────────────────
    if (status === 401 && !originalRequest._retry && !isAuthEndpoint) {
      const refreshToken = localStorage.getItem(TOKEN_KEYS.REFRESH);

      if (!refreshToken) {
        log.warn('No refresh token found — forcing logout');
        forceLogout();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return apiClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        log.info('Access token expired — attempting silent refresh');
        const { data } = await axios.post(`${BASE_URL}/token/refresh/`, {
          refresh: refreshToken,
        });

        const newAccessToken = data.access;
        localStorage.setItem(TOKEN_KEYS.ACCESS, newAccessToken);
        localStorage.setItem(TOKEN_KEYS.LEGACY, newAccessToken);
        if (data.refresh) localStorage.setItem(TOKEN_KEYS.REFRESH, data.refresh);

        apiClient.defaults.headers.common.Authorization = `Bearer ${newAccessToken}`;
        processQueue(null, newAccessToken);
        log.info('Token refreshed successfully');

        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        log.error('Token refresh failed — forcing logout', refreshError.message);
        forceLogout();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
export { TOKEN_KEYS, BASE_URL };
