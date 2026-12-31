import { Router } from "express";
import {
  deleteConversation,
  exportConversation,
  getConversation,
  listConversations,
} from "../services/conversationService.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    res.json(await listConversations(req.user.workspaceKey));
  } catch (err) {
    next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    res.json(await getConversation(req.params.id, req.user.workspaceKey));
  } catch (err) {
    next(err);
  }
});

router.get("/:id/export", async (req, res, next) => {
  try {
    const format = req.query.format === "txt" ? "txt" : "json";
    const exported = await exportConversation(req.params.id, format, req.user.workspaceKey);
    res.setHeader("Content-Type", exported.contentType);
    res.setHeader("Content-Disposition", `attachment; filename="${exported.filename}"`);
    res.send(exported.body);
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    res.json(await deleteConversation(req.params.id, req.user.workspaceKey));
  } catch (err) {
    next(err);
  }
});

export default router;
