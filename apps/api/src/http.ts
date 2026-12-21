import type { NextFunction, Request, Response } from "express";
import { AppError, UnauthorizedError, type Principal } from "@pdf-maker/core";
import type { AppContainer } from "./container.js";

export type AuthedRequest = Request & { principal?: Principal };

export function asyncHandler(
  fn: (req: AuthedRequest, res: Response, next: NextFunction) => Promise<unknown>,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req as AuthedRequest, res, next)).catch(next);
  };
}

export function requireAuth(container: AppContainer) {
  return asyncHandler(async (req, _res, next) => {
    const header = req.header("authorization");
    const bearer = header?.startsWith("Bearer ") ? header.slice(7) : undefined;
    const cookieToken = (req as Request & { cookies?: Record<string, string> }).cookies?.pm_session;
    const apiKey = req.header("x-api-key");

    if (apiKey) {
      req.principal = await container.services.apiKeys.verify(apiKey);
      next();
      return;
    }

    const token = bearer || cookieToken;
    if (!token) throw new UnauthorizedError();
    const principal = await container.auth.verifySession(token);
    if (!principal) throw new UnauthorizedError("Invalid session");
    req.principal = principal;
    next();
  });
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    res.status(err.status).json({ success: false, message: err.message, code: err.code, details: err.details });
    return;
  }
  const message = err instanceof Error ? err.message : "Internal server error";
  res.status(500).json({ success: false, message });
}
