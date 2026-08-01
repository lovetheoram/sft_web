import apiClient, { BASE_URL } from './services/api';

// Derived host URL (without trailing /api) for legacy components constructing `${API_BASE_URL}/api/...`
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || BASE_URL || 'http://localhost:8000/api').replace(/\/api\/?$/, '');

export const API = apiClient.defaults.baseURL;
export default apiClient;
