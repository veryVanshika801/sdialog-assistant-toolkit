import { Router } from "express";
import { requireFields, validateEnum } from "../middleware/validateRequest.js";
import { deleteEvaluation, getEvaluation, listEvaluations, runEvaluation } from "../services/evaluationService.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const conversationId = typeof req.query.conversation_id === "string" ? req.query.conversation_id : null;
    res.json(await listEvaluations(conversationId, req.user.workspaceKey));
  } catch (err) {
    next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    res.json(await getEvaluation(req.params.id, req.user.workspaceKey));
  } catch (err) {
    next(err);
  }
});

router.post(
  "/",
  requireFields(["conversation_id"]),
  validateEnum("mode", ["auto", "sdialog", "demo"]),
  async (req, res, next) => {
    try {
      res.status(201).json(await runEvaluation(req.body, req.user.workspaceKey));
    } catch (err) {
      next(err);
    }
  }
);

router.delete("/:id", async (req, res, next) => {
  try {
    res.json(await deleteEvaluation(req.params.id, req.user.workspaceKey));
  } catch (err) {
    next(err);
  }
});

export default router;
