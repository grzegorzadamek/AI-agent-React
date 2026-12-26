import type { RequestHandler } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { AppError } from "../utils/errors.js";

const issuer = "https://token.actions.githubusercontent.com";
const audience = "uptime-monitor-worker";
const repository = "grzegorzadamek/AI-agent-React";
const workflowRef = `${repository}/.github/workflows/uptime-monitor.yml@refs/heads/main`;
const jwks = createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks`));

export const requireGitHubActionsWorker: RequestHandler = async (
  req,
  _res,
  next,
) => {
  const token = req.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!token) {
    return next(
      new AppError(401, "UNAUTHORIZED", "Missing or invalid workflow token."),
    );
  }

  try {
    const { payload } = await jwtVerify(token, jwks, {
      issuer,
      audience,
      algorithms: ["RS256"],
    });
    const validWorkflow =
      payload.repository === repository &&
      payload.repository_id === "1282263599" &&
      payload.ref === "refs/heads/main" &&
      payload.workflow_ref === workflowRef &&
      (payload.event_name === "schedule" ||
        payload.event_name === "workflow_dispatch");

    if (!validWorkflow) {
      return next(
        new AppError(
          403,
          "FORBIDDEN",
          "Workflow is not authorized to run monitor checks.",
        ),
      );
    }

    return next();
  } catch (error) {
    console.warn(
      "[worker-auth] GitHub Actions OIDC verification failed.",
      error instanceof Error ? error.message : error,
    );
    return next(
      new AppError(401, "UNAUTHORIZED", "Missing or invalid workflow token."),
    );
  }
};
