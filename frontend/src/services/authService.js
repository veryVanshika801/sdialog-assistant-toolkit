import { apiRequest } from "./api";

export const authService = {
  getStatus: () => apiRequest("/auth/status", { skipAuth: true }),
  setup: (payload) =>
    apiRequest("/auth/setup", { method: "POST", body: payload, skipAuth: true }),
  login: (payload) =>
    apiRequest("/auth/login", { method: "POST", body: payload, skipAuth: true }),
  demo: () => apiRequest("/auth/demo", { method: "POST", skipAuth: true }),
  me: () => apiRequest("/auth/me", { skipUnauthorizedEvent: true }),
  logout: () => apiRequest("/auth/logout", { method: "POST", skipUnauthorizedEvent: true }),
  resetDemo: () => apiRequest("/auth/reset-demo", { method: "POST" }),
};
