import { Router } from "express";
import { requireFields, validateNumericRange, validateStringLength } from "../middleware/validateRequest.js";
import { createAgent, deleteAgent, getAgent, listAgents, updateAgent } from "../services/agentService.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    res.json(await listAgents(req.user.workspaceKey));
  } catch (err) {
    next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    res.json(await getAgent(req.params.id, req.user.workspaceKey));
  } catch (err) {
    next(err);
  }
});

router.post(
  "/",
  requireFields(["name", "model_name"]),
  validateStringLength("name", { min: 1, max: 80 }),
  validateStringLength("model_name", { min: 1, max: 120 }),
  validateStringLength("system_prompt", { max: 4000 }),
  validateNumericRange("temperature", { min: 0, max: 2 }),
  validateNumericRange("max_tokens", { min: 16, max: 32768, integer: true }),
  async (req, res, next) => {
    try {
      const result = await createAgent(req.body, req.user.workspaceKey);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  }
);

router.put(
  "/:id",
  validateStringLength("name", { min: 1, max: 80 }),
  validateStringLength("model_name", { min: 1, max: 120 }),
  validateStringLength("system_prompt", { max: 4000 }),
  validateNumericRange("temperature", { min: 0, max: 2 }),
  validateNumericRange("max_tokens", { min: 16, max: 32768, integer: true }),
  async (req, res, next) => {
    try {
      res.json(await updateAgent(req.params.id, req.body || {}, req.user.workspaceKey));
    } catch (err) {
      next(err);
    }
  }
);

router.delete("/:id", async (req, res, next) => {
  try {
    res.json(await deleteAgent(req.params.id, req.user.workspaceKey));
  } catch (err) {
    next(err);
  }
});

export default router;
