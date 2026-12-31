import crypto from "node:crypto";

import { config } from "../config.js";
import { HttpError } from "../middleware/errorHandler.js";
import { getStoreState, saveStoreState } from "../storage/persistentStore.js";

const SCRYPT_KEYLEN = 64;

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function hashToken(token) {
  return crypto.createHash("sha256").update(String(token)).digest("hex");
}

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(String(password), salt, SCRYPT_KEYLEN).toString("hex");
  return { salt, hash };
}

function verifyPassword(password, salt, expectedHashHex) {
  if (!salt || !expectedHashHex) return false;
  const actual = crypto.scryptSync(String(password), salt, SCRYPT_KEYLEN);
  const expected = Buffer.from(expectedHashHex, "hex");
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function pruneExpiredSessions(state) {
  const now = Date.now();
  let changed = false;
  for (const [tokenHash, session] of Object.entries(state.auth.sessions)) {
    if (!session || !session.expiresAt || session.expiresAt <= now) {
      delete state.auth.sessions[tokenHash];
      changed = true;
    }
  }
  return changed;
}

function createSession(user) {
  const state = getStoreState();
  pruneExpiredSessions(state);
  const token = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashToken(token);
  const expiresAt = Date.now() + config.sessionTtlMs;
  state.auth.sessions[tokenHash] = {
    user,
    createdAt: Date.now(),
    expiresAt,
  };
  saveStoreState();
  return {
    token,
    user: {
      ...user,
      expiresAt: new Date(expiresAt).toISOString(),
    },
  };
}

export function getAuthStatus() {
  const state = getStoreState();
  const envConfigured = Boolean(config.adminEmail && config.adminPassword);
  const localAdminConfigured = Boolean(state.auth.admin?.hash);
  return {
    setupRequired: !envConfigured && !localAdminConfigured,
    envConfigured,
    localAdminConfigured,
    demoEnabled: config.demoAccountEnabled,
    authMode: envConfigured ? "environment-configured" : localAdminConfigured ? "local-scrypt" : "first-run-setup",
  };
}

export function setupLocalAdmin({ email, password, displayName }) {
  const status = getAuthStatus();
  if (!status.setupRequired) {
    throw new HttpError(409, "Workspace account is already configured.");
  }
  const normalizedEmail = normalizeEmail(email);
  if (!isValidEmail(normalizedEmail)) {
    throw new HttpError(400, "Enter a valid email address.");
  }
  if (typeof password !== "string" || password.length < 8) {
    throw new HttpError(400, "Password must be at least 8 characters long.");
  }

  const state = getStoreState();
  const { salt, hash } = hashPassword(password);
  const safeName = String(displayName || normalizedEmail.split("@")[0] || "Workspace Admin").trim().slice(0, 80);

  state.auth.admin = {
    id: "user_admin",
    email: normalizedEmail,
    displayName: safeName,
    salt,
    hash,
    createdAt: new Date().toISOString(),
  };
  saveStoreState();

  return createSession({
    id: "user_admin",
    email: normalizedEmail,
    displayName: safeName,
    role: "admin",
    accountType: "local",
    workspaceKey: "workspace",
  });
}

export function loginWithPassword({ email, password }) {
  const normalizedEmail = normalizeEmail(email);
  if (!isValidEmail(normalizedEmail) || typeof password !== "string" || !password) {
    throw new HttpError(400, "Valid email and password are required.");
  }

  // 1. Environment-configured admin overrides local fallback
  if (config.adminEmail && config.adminPassword) {
    const emailMatches = normalizedEmail === config.adminEmail;
    const providedBuf = Buffer.from(password, "utf8");
    const expectedBuf = Buffer.from(config.adminPassword, "utf8");
    const passwordMatches =
      providedBuf.length === expectedBuf.length && crypto.timingSafeEqual(providedBuf, expectedBuf);

    if (!emailMatches || !passwordMatches) {
      throw new HttpError(401, "Invalid email or password.");
    }

    return createSession({
      id: "user_env_admin",
      email: config.adminEmail,
      displayName: "Workspace Admin",
      role: "admin",
      accountType: "env",
      workspaceKey: "workspace",
    });
  }

  // 2. Local scrypt-hashed account
  const state = getStoreState();
  const admin = state.auth.admin;
  if (!admin) {
    throw new HttpError(401, "No workspace account exists yet. Complete first-run setup or continue with the Demo Account.");
  }
  if (normalizedEmail !== admin.email || !verifyPassword(password, admin.salt, admin.hash)) {
    throw new HttpError(401, "Invalid email or password.");
  }

  return createSession({
    id: admin.id,
    email: admin.email,
    displayName: admin.displayName,
    role: "admin",
    accountType: "local",
    workspaceKey: "workspace",
  });
}

export function loginDemoAccount() {
  if (!config.demoAccountEnabled) {
    throw new HttpError(403, "Demo account access is disabled by server configuration.");
  }
  return createSession({
    id: "user_demo",
    email: "demo@sdialog.studio",
    displayName: "Demo Researcher",
    role: "demo",
    accountType: "demo",
    workspaceKey: "demo",
  });
}

export function getSessionFromToken(token) {
  if (!token || typeof token !== "string") return null;
  const state = getStoreState();
  const pruned = pruneExpiredSessions(state);
  const tokenHash = hashToken(token);
  const entry = state.auth.sessions[tokenHash];
  if (!entry || !entry.expiresAt || entry.expiresAt <= Date.now()) {
    if (entry) delete state.auth.sessions[tokenHash];
    if (pruned || entry) saveStoreState();
    return null;
  }
  if (pruned) saveStoreState();
  return {
    ...entry.user,
    expiresAt: new Date(entry.expiresAt).toISOString(),
  };
}

export function revokeToken(token) {
  if (!token || typeof token !== "string") return false;
  const state = getStoreState();
  const tokenHash = hashToken(token);
  const existed = Boolean(state.auth.sessions[tokenHash]);
  if (existed) {
    delete state.auth.sessions[tokenHash];
    saveStoreState();
  }
  return existed;
}
