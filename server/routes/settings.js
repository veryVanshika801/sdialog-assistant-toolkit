import { Router } from "express";
import { getPublicConfig } from "../config.js";
import { HttpError } from "../middleware/errorHandler.js";
import { probePythonService } from "../services/pythonBridge.js";
import { getStoreState, saveStoreState } from "../storage/persistentStore.js";

const router = Router();
const ALLOWED_PROVIDERS = ["openai", "anthropic", "google", "azure", "aws", "ollama", "huggingface"];

router.get("/", async (_req, res, next) => {
  try {
    const state = getStoreState();
    const python = await probePythonService();
    res.json({
      settings: state.settings,
      config: getPublicConfig(state.settings),
      pythonService: python,
    });
  } catch (err) {
    next(err);
  }
});

router.put("/", (req, res, next) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const state = getStoreState();

    if (body.defaultProvider !== undefined) {
      if (!ALLOWED_PROVIDERS.includes(body.defaultProvider)) {
        throw new HttpError(400, `Provider must be one of: ${ALLOWED_PROVIDERS.join(", ")}.`);
      }
      state.settings.defaultProvider = body.defaultProvider;
    }

    if (body.defaultModel !== undefined) {
      const model = String(body.defaultModel).trim();
      if (!model || model.length > 120) {
        throw new HttpError(400, "defaultModel must be a non-empty string (max 120 characters).");
      }
      state.settings.defaultModel = model;
    }

    if (body.defaultTemperature !== undefined) {
      const temp = Number(body.defaultTemperature);
      if (Number.isNaN(temp) || temp < 0 || temp > 2) {
        throw new HttpError(400, "defaultTemperature must be between 0 and 2.");
      }
      state.settings.defaultTemperature = temp;
    }

    if (body.defaultMaxTokens !== undefined) {
      const tokens = Number(body.defaultMaxTokens);
      if (!Number.isInteger(tokens) || tokens < 16 || tokens > 32768) {
        throw new HttpError(400, "defaultMaxTokens must be an integer between 16 and 32768.");
      }
      state.settings.defaultMaxTokens = tokens;
    }

    if (body.demoModeFallback !== undefined) {
      state.settings.demoModeFallback = Boolean(body.demoModeFallback);
    }

    state.settings.updatedAt = new Date().toISOString();
    saveStoreState();

    res.json({
      settings: state.settings,
      config: getPublicConfig(state.settings),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
