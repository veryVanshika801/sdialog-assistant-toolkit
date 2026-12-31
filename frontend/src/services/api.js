const API_BASE = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/+$/, "");

// Bearer token is kept strictly in JS memory (never written to localStorage/sessionStorage)
let inMemoryToken = null;
let unauthorizedHandler = null;

export function setAuthToken(token) {
  inMemoryToken = token || null;
}

export function getAuthToken() {
  return inMemoryToken;
}

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = typeof fn === "function" ? fn : null;
}

export class ApiError extends Error {
  constructor(message, status, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function apiRequest(endpoint, options = {}) {
  const path = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const url = `${API_BASE}${path}`;
  const headers = {
    ...(options.body !== undefined ? { "Content-Type": "application/json" } : {}),
    ...(inMemoryToken && !options.skipAuth ? { Authorization: `Bearer ${inMemoryToken}` } : {}),
    ...(options.headers || {}),
  };

  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch (err) {
    throw new ApiError(`Unable to reach API server: ${err.message}`, 0);
  }

  const contentType = response.headers.get("content-type") || "";
  if (!response.ok) {
    let payload = null;
    try {
      payload = contentType.includes("application/json")
        ? await response.json()
        : { error: await response.text() };
    } catch {
      payload = null;
    }
    if (response.status === 401 && !options.skipUnauthorizedEvent && !path.startsWith("/auth/")) {
      if (unauthorizedHandler) unauthorizedHandler();
    }
    throw new ApiError(
      payload?.error || payload?.detail || `Request failed with HTTP ${response.status}`,
      response.status,
      payload?.details || null
    );
  }

  if (options.rawText) {
    return response.text();
  }
  return response.json();
}

export function getHealth() {
  return apiRequest("/health", { skipAuth: true });
}

export function getAnalytics() {
  return apiRequest("/analytics");
}
