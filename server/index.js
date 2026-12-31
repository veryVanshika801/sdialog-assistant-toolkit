import cors from "cors";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { config } from "./config.js";
import { requireAuth } from "./middleware/auth.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { ensureJsonObject } from "./middleware/validateRequest.js";
import agentsRouter from "./routes/agents.js";
import analyticsRouter from "./routes/analytics.js";
import authRouter from "./routes/auth.js";
import conversationsRouter from "./routes/conversations.js";
import evaluationsRouter from "./routes/evaluations.js";
import healthRouter from "./routes/health.js";
import personasRouter from "./routes/personas.js";
import settingsRouter from "./routes/settings.js";
import simulationsRouter from "./routes/simulations.js";

export function createApp() {
  const app = express();
  app.set("trust proxy", true);
  app.disable("x-powered-by");

  // Basic security headers (no X-Frame-Options to remain compatible with preview iframes)
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "same-origin");
    next();
  });

  // Restrict cross-origin credentialed requests to configured origins
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (config.allowedOrigins.includes(origin)) return callback(null, true);
        return callback(null, false);
      },
      credentials: false,
      allowedHeaders: ["Content-Type", "Authorization"],
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    })
  );

  app.use(express.json({ limit: "2mb" }));
  app.use(ensureJsonObject);

  // Public API routes
  app.use("/api/health", healthRouter);
  app.use("/api/auth", authRouter);

  // Protected application API routes (require valid Bearer session token)
  app.use("/api/agents", requireAuth, agentsRouter);
  app.use("/api/personas", requireAuth, personasRouter);
  app.use("/api/simulations", requireAuth, simulationsRouter);
  app.use("/api/conversations", requireAuth, conversationsRouter);
  app.use("/api/evaluations", requireAuth, evaluationsRouter);
  app.use("/api/analytics", requireAuth, analyticsRouter);
  app.use("/api/settings", requireAuth, settingsRouter);

  // Unknown API routes return clean JSON 404
  app.use("/api", notFoundHandler);

  // Serve built React Studio frontend
  if (fs.existsSync(config.frontendDistDir)) {
    app.use(express.static(config.frontendDistDir));
    app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
      res.sendFile(path.join(config.frontendDistDir, "index.html"));
    });
  } else {
    app.get("/", (_req, res) => {
      res.status(503).json({
        error: "Frontend bundle not built yet. Run `npm run build` first.",
      });
    });
  }

  app.use(errorHandler);
  return app;
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  const app = createApp();
  app.listen(config.port, config.host, () => {
    console.log(`SDialog Studio server listening on http://${config.host}:${config.port}`);
    console.log(`> Python integration URL: ${config.pythonServiceUrl}`);
    console.log(`> Persistent store file: ${config.dataFile}`);
    console.log(`> Demo fallback mode: ${config.demoMode ? "enabled" : "disabled"}`);
  });
}
