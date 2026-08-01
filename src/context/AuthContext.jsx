/**
 * =============================================================================
 * 🔐 AUTH CONTEXT — Global Authentication State Provider
 * =============================================================================
 * Provides: user, token, isAuthenticated, role flags, flatId, buildingId
 * Methods:  login(), logout(), refreshProfile()
 * Guards:   Shows LoadingSpinner during initial token verification
 * Events:   Listens for 'auth_logout' dispatched by Axios 401 interceptor
 * =============================================================================
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import authService from '../services/authService';
import LoadingSpinner from '../components/common/LoadingSpinner';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(
    () => localStorage.getItem('access_token') || localStorage.getItem('token') || null
  );
  const [loading, setLoading] = useState(true);

  // ── Initial Auth Verification ─────────────────────────────────────────────
  useEffect(() => {
    const initAuth = async () => {
      const currentToken =
        localStorage.getItem('access_token') || localStorage.getItem('token');
      if (currentToken) {
        try {
          const userData = await authService.getCurrentUser();
          setUser(userData);
          setToken(currentToken);
          localStorage.setItem('user', JSON.stringify(userData));
        } catch {
          // Token invalid/expired — clean logout
          authService.logout();
          setUser(null);
          setToken(null);
        }
      }
      setLoading(false);
    };

    initAuth();

    // Listen for 401 force-logout dispatched by Axios interceptor
    const handleAuthLogout = () => {
      setUser(null);
      setToken(null);
    };
    window.addEventListener('auth_logout', handleAuthLogout);
    return () => window.removeEventListener('auth_logout', handleAuthLogout);
  }, []);

  // ── Login ─────────────────────────────────────────────────────────────────
  const login = useCallback(async (credentials) => {
    const data = await authService.login(credentials);
    const userProfile = data.user || (await authService.getCurrentUser());
    setUser(userProfile);
    setToken(data.access);
    localStorage.setItem('user', JSON.stringify(userProfile));
    return userProfile;
  }, []);

  // ── Logout ────────────────────────────────────────────────────────────────
  const logout = useCallback(() => {
    authService.logout();
    setUser(null);
    setToken(null);
  }, []);

  // ── Silent Profile Refresh ────────────────────────────────────────────────
  /**
   * Re-fetch the current user's profile from the server without logging out.
   * Useful after profile edits to sync UI state.
   */
  const refreshProfile = useCallback(async () => {
    try {
      const userData = await authService.refreshProfile();
      setUser(userData);
      return userData;
    } catch (err) {
      // If refresh fails (e.g. token gone), gracefully logout
      logout();
      throw err;
    }
  }, [logout]);

  // ── Derived Role Flags ────────────────────────────────────────────────────
  const isSuperAdmin = user?.role === 'admin' && !user?.flat;
  const isBuildingAdmin = user?.role === 'admin' && !!user?.flat;
  const isAdmin = user?.role === 'admin';
  const isResident = user?.role === 'resident';

  // Convenience accessors — avoids deeply nested access in components
  const flatId = user?.flat?.id ?? user?.flat ?? null;
  const buildingId = user?.flat?.building?.id ?? null;
  const hasFlatAssigned = !!user?.flat;

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!token && !!user,
    role: user?.role ?? 'guest',
    isAdmin,
    isSuperAdmin,
    isBuildingAdmin,
    isResident,
    hasFlatAssigned,
    flatId,
    buildingId,
    login,
    logout,
    refreshProfile,
    setUser,         // escape hatch for optimistic UI updates
  };

  // Block render during auth initialization to prevent flash of unauthenticated UI
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-sky-100 to-indigo-100">
        <LoadingSpinner size="lg" label="Initializing secure session..." />
      </div>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

/**
 * useAuth — access global auth context.
 * Must be used inside <AuthProvider>.
 * @returns {AuthContextValue}
 */
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
