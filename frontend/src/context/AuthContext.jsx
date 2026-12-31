import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { setAuthToken, setUnauthorizedHandler } from "../services/api";
import { authService } from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authStatus, setAuthStatus] = useState({
    setupRequired: false,
    envConfigured: false,
    demoEnabled: true,
    loaded: false,
  });
  const [authError, setAuthError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const clearSession = useCallback(() => {
    setAuthToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  const refreshStatus = useCallback(async () => {
    try {
      const status = await authService.getStatus();
      setAuthStatus({ ...status, loaded: true });
    } catch {
      setAuthStatus((prev) => ({ ...prev, loaded: true }));
    }
  }, []);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  const login = useCallback(async (email, password) => {
    setSubmitting(true);
    setAuthError(null);
    try {
      const result = await authService.login({ email, password });
      setAuthToken(result.token);
      setUser(result.user);
      return result.user;
    } catch (err) {
      setAuthError(err.message);
      throw err;
    } finally {
      setSubmitting(false);
    }
  }, []);

  const setupAccount = useCallback(async ({ email, password, displayName }) => {
    setSubmitting(true);
    setAuthError(null);
    try {
      const result = await authService.setup({ email, password, displayName });
      setAuthToken(result.token);
      setUser(result.user);
      setAuthStatus((prev) => ({ ...prev, setupRequired: false, localAdminConfigured: true }));
      return result.user;
    } catch (err) {
      setAuthError(err.message);
      throw err;
    } finally {
      setSubmitting(false);
    }
  }, []);

  const enterDemo = useCallback(async () => {
    setSubmitting(true);
    setAuthError(null);
    try {
      const result = await authService.demo();
      setAuthToken(result.token);
      setUser(result.user);
      return result.user;
    } catch (err) {
      setAuthError(err.message);
      throw err;
    } finally {
      setSubmitting(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Clear local session regardless of network errors
    } finally {
      clearSession();
    }
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isDemo: user?.accountType === "demo",
        authStatus,
        authError,
        setAuthError,
        submitting,
        login,
        setupAccount,
        enterDemo,
        logout,
        refreshStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
