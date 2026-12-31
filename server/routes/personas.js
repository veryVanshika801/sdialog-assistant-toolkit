import { Router } from "express";
import { requireFields, validateNumericRange, validateStringLength } from "../middleware/validateRequest.js";
import { createPersona, deletePersona, getPersona, listPersonas, updatePersona } from "../services/agentService.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    res.json(await listPersonas(req.user.workspaceKey));
  } catch (err) {
    next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    res.json(await getPersona(req.params.id, req.user.workspaceKey));
  } catch (err) {
    next(err);
  }
});

router.post(
  "/",
  requireFields(["name", "role"]),
  validateStringLength("name", { min: 1, max: 100 }),
  validateStringLength("role", { min: 1, max: 120 }),
  validateStringLength("background", { max: 2500 }),
  validateStringLength("rules", { max: 2500 }),
  validateNumericRange("age", { min: 0, max: 130, integer: true }),
  async (req, res, next) => {
    try {
      res.status(201).json(await createPersona(req.body, req.user.workspaceKey));
    } catch (err) {
      next(err);
    }
  }
);

router.put(
  "/:id",
  validateStringLength("name", { min: 1, max: 100 }),
  validateStringLength("role", { min: 1, max: 120 }),
  validateStringLength("background", { max: 2500 }),
  validateStringLength("rules", { max: 2500 }),
  validateNumericRange("age", { min: 0, max: 130, integer: true }),
  async (req, res, next) => {
    try {
      res.json(await updatePersona(req.params.id, req.body || {}, req.user.workspaceKey));
    } catch (err) {
      next(err);
    }
  }
);

router.delete("/:id", async (req, res, next) => {
  try {
    res.json(await deletePersona(req.params.id, req.user.workspaceKey));
  } catch (err) {
    next(err);
  }
});

export default router;
