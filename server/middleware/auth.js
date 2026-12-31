import { HttpError } from "./errorHandler.js";
import { getSessionFromToken } from "../services/authService.js";

const AUTH_ATTEMPTS = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 30;

export function extractBearerToken(req) {
  const header = req.headers?.authorization || "";
  if (header.toLowerCase().startsWith("bearer ")) {
    return header.slice(7).trim();
  }
  return null;
}

export function requireAuth(req, _res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return next(new HttpError(401, "Authentication required. Sign in or continue with the Demo Account."));
  }
  const user = getSessionFromToken(token);
  if (!user) {
    return next(new HttpError(401, "Session expired or invalid. Please sign in again."));
  }
  req.user = user;
  req.authToken = token;
  return next();
}

export function authRateLimit(req, _res, next) {
  const ip = req.ip || req.socket?.remoteAddress || "unknown";
  const now = Date.now();
  const entry = AUTH_ATTEMPTS.get(ip) || { count: 0, resetAt: now + WINDOW_MS };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + WINDOW_MS;
  }
  entry.count += 1;
  AUTH_ATTEMPTS.set(ip, entry);
  if (entry.count > MAX_ATTEMPTS) {
    return next(new HttpError(429, "Too many authentication attempts. Please wait a few minutes and try again."));
  }
  return next();
}
