/**
 * =============================================================================
 * 🔐 AUTH SERVICE — Login, Signup, Profile, Password Management
 * =============================================================================
 */

import apiClient, { TOKEN_KEYS } from './api';

export const authService = {
  /**
   * Login user — stores tokens in localStorage (canonical snake_case keys).
   */
  login: async (credentials) => {
    const { data } = await apiClient.post('/token/', credentials);
    if (data.access) {
      localStorage.setItem(TOKEN_KEYS.ACCESS, data.access);
      localStorage.setItem(TOKEN_KEYS.LEGACY, data.access);
    }
    if (data.refresh) {
      localStorage.setItem(TOKEN_KEYS.REFRESH, data.refresh);
    }
    return data;
  },

  /**
   * Signup user — stores tokens immediately on successful registration.
   */
  signup: async (userData) => {
    const { data } = await apiClient.post('/signup/', userData);
    if (data.access) {
      localStorage.setItem(TOKEN_KEYS.ACCESS, data.access);
      localStorage.setItem(TOKEN_KEYS.LEGACY, data.access);
    }
    if (data.refresh) {
      localStorage.setItem(TOKEN_KEYS.REFRESH, data.refresh);
    }
    return data;
  },

  /** GET /api/currentUser/ — fetch authenticated user's profile */
  getCurrentUser: async () => {
    const { data } = await apiClient.get('/currentUser/');
    return data;
  },

  /** GET /api/currentMember/ — fetch authenticated user's member profile */
  getCurrentMember: async () => {
    const { data } = await apiClient.get('/currentMember/');
    return data;
  },

  /**
   * Re-fetch and persist user profile silently (used by AuthContext.refreshProfile).
   * Returns updated user data without triggering a logout.
   */
  refreshProfile: async () => {
    const { data } = await apiClient.get('/currentUser/');
    localStorage.setItem('user', JSON.stringify(data));
    return data;
  },

  /**
   * Clear all auth state — localStorage + dispatch 'auth_logout' event.
   * Axios interceptor listens for this event to clear AuthContext state.
   */
  logout: () => {
    Object.values(TOKEN_KEYS).forEach((key) => localStorage.removeItem(key));
    localStorage.removeItem('user');
    window.dispatchEvent(new Event('auth_logout'));
  },
};

export default authService;
