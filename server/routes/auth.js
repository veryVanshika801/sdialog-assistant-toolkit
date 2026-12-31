import { Router } from "express";
import { authRateLimit, extractBearerToken, requireAuth } from "../middleware/auth.js";
import {
  getAuthStatus,
  loginDemoAccount,
  loginWithPassword,
  revokeToken,
  setupLocalAdmin,
} from "../services/authService.js";
import { resetDemoWorkspace } from "../storage/persistentStore.js";

const router = Router();

router.get("/status", (_req, res) => {
  res.json(getAuthStatus());
});

router.post("/setup", authRateLimit, (req, res, next) => {
  try {
    const result = setupLocalAdmin(req.body || {});
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.post("/login", authRateLimit, (req, res, next) => {
  try {
    const result = loginWithPassword(req.body || {});
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post("/demo", authRateLimit, (_req, res, next) => {
  try {
    const result = loginDemoAccount();
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

router.post("/logout", (req, res) => {
  const token = extractBearerToken(req);
  if (token) revokeToken(token);
  res.json({ loggedOut: true });
});

router.post("/reset-demo", requireAuth, (req, res, next) => {
  try {
    if (req.user.accountType !== "demo" && req.user.role !== "admin") {
      return res.status(403).json({ error: "Not permitted to reset demo data." });
    }
    resetDemoWorkspace();
    res.json({ reset: true, workspace: "demo" });
  } catch (err) {
    next(err);
  }
});

export default router;
