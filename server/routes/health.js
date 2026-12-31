import { Router } from "express";
import { getPublicConfig } from "../config.js";
import { probePythonService } from "../services/pythonBridge.js";
import { getStoreState } from "../storage/persistentStore.js";

const router = Router();

router.get("/", async (_req, res, next) => {
  try {
    const python = await probePythonService();
    const state = getStoreState();
    res.json({
      status: "ok",
      service: "sdialog-studio-server",
      pythonService: python,
      config: getPublicConfig(state.settings),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

router.get("/config", (_req, res) => {
  res.json(getPublicConfig(getStoreState().settings));
});

export default router;
