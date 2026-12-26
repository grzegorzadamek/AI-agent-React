import { Router } from "express";
import { requireGitHubActionsWorker } from "../middleware/requireGitHubActionsWorker.js";
import { processDueMonitors } from "../services/monitorService.js";

export const workerRoutes = Router();

workerRoutes.post(
  "/internal/monitor-check",
  requireGitHubActionsWorker,
  async (_req, res, next) => {
    try {
      await processDueMonitors();
      return res.json({ success: true });
    } catch (error) {
      return next(error);
    }
  },
);
