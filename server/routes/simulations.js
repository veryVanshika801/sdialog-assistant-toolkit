import { Router } from "express";
import { requireFields, validateEnum, validateNumericRange, validateStringLength } from "../middleware/validateRequest.js";
import { getSimulation, listSimulations, runSimulation } from "../services/simulationService.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    res.json(await listSimulations(req.user.workspaceKey));
  } catch (err) {
    next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    res.json(await getSimulation(req.params.id, req.user.workspaceKey));
  } catch (err) {
    next(err);
  }
});

router.post(
  "/",
  requireFields(["title", "agent_a_id", "agent_b_id"]),
  validateStringLength("title", { min: 1, max: 160 }),
  validateStringLength("context_circumstances", { max: 2000 }),
  validateStringLength("objective", { max: 1000 }),
  validateNumericRange("max_turns", { min: 2, max: 30, integer: true }),
  validateEnum("mode", ["auto", "sdialog", "demo"]),
  async (req, res, next) => {
    try {
      res.status(201).json(await runSimulation(req.body, req.user.workspaceKey));
    } catch (err) {
      next(err);
    }
  }
);

export default router;
