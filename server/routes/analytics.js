import { Router } from "express";
import { listAgents, listPersonas } from "../services/agentService.js";
import { listConversations } from "../services/conversationService.js";
import { listEvaluations } from "../services/evaluationService.js";
import { listSimulations } from "../services/simulationService.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const workspaceKey = req.user.workspaceKey;
    const [agents, personas, simulations, conversations, evaluations] = await Promise.all([
      listAgents(workspaceKey),
      listPersonas(workspaceKey),
      listSimulations(workspaceKey),
      listConversations(workspaceKey),
      listEvaluations(null, workspaceKey),
    ]);

    const evalItems = evaluations.items || [];
    const passedCount = evalItems.filter((e) => e.passed === true).length;
    const passRate = evalItems.length ? Number(((passedCount / evalItems.length) * 100).toFixed(1)) : 0;

    const convItems = conversations.items || [];
    const totalTurns = convItems.reduce((sum, c) => sum + (c.turn_count || c.turns?.length || 0), 0);
    const avgTurns = convItems.length ? Number((totalTurns / convItems.length).toFixed(1)) : 0;

    const metricBreakdownMap = new Map();
    for (const item of evalItems) {
      const entry = metricBreakdownMap.get(item.metric_name) || {
        metric: item.metric_name,
        count: 0,
        passed: 0,
        scoreSum: 0,
      };
      entry.count += 1;
      if (item.passed) entry.passed += 1;
      entry.scoreSum += Number(item.score || 0);
      metricBreakdownMap.set(item.metric_name, entry);
    }

    const metricBreakdown = Array.from(metricBreakdownMap.values()).map((entry) => {
      const avgScore = Number((entry.scoreSum / entry.count).toFixed(2));
      const isRatio = !entry.metric.toLowerCase().includes("words") && avgScore >= 0 && avgScore <= 1;
      const scorePercent = isRatio ? Number((avgScore * 100).toFixed(1)) : null;
      return {
        metric: entry.metric,
        runs: entry.count,
        passed: entry.passed,
        passRate: Number(((entry.passed / entry.count) * 100).toFixed(1)),
        avgScore,
        scorePercent,
        isRatio,
      };
    });

    const turnsByConversation = convItems.slice(0, 8).map((c) => ({
      name: c.title.length > 20 ? `${c.title.slice(0, 19)}…` : c.title,
      turns: c.turn_count || c.turns?.length || 0,
      events: c.events?.length || 0,
    }));

    const modeBreakdown = [
      { mode: "Demo", count: convItems.filter((c) => c.source_mode === "demo").length },
      { mode: "SDialog Live", count: convItems.filter((c) => c.source_mode === "sdialog").length },
    ];

    const recentActivity = [
      ...convItems.slice(0, 5).map((c) => ({
        id: `conv-${c.id}`,
        type: "conversation",
        title: c.title,
        subtitle: `${c.turn_count || c.turns?.length || 0} messages · ${c.source_mode === "sdialog" ? "SDialog Live" : "Sample Demo Data"}`,
        timestamp: c.created_at,
      })),
      ...evalItems.slice(0, 4).map((e) => ({
        id: `eval-${e.id}`,
        type: "evaluation",
        title: e.metric_name,
        subtitle: `${e.passed ? "Passed" : "Needs attention"} · score ${Number(e.score || 0).toFixed(2)}`,
        timestamp: e.created_at,
      })),
    ]
      .sort((a, b) => String(b.timestamp || "").localeCompare(String(a.timestamp || "")))
      .slice(0, 6);

    res.json({
      source_mode: conversations.source_mode,
      workspace: workspaceKey,
      summary: {
        agents: agents.items.length,
        personas: personas.items.length,
        simulations: simulations.items.length,
        conversations: convItems.length,
        evaluations: evalItems.length,
        passedEvaluations: passedCount,
        passRate,
        avgTurns,
        totalTurns,
      },
      metricBreakdown,
      turnsByConversation,
      modeBreakdown,
      recentActivity,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
