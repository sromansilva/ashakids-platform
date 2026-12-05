import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

const REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{8,64}$/;

declare global {
  namespace Express {
    interface Request {
      requestId?: string;
    }
  }
}

export function resolveRequestId(rawHeader: string | string[] | undefined): string {
  const candidate = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
  if (typeof candidate === 'string') {
    const trimmed = candidate.trim();
    if (REQUEST_ID_PATTERN.test(trimmed)) {
      return trimmed;
    }
  }
  return randomUUID();
}

export function getRequestId(req: Request, res?: Response): string {
  if (typeof req.requestId === 'string' && req.requestId.length > 0) {
    return req.requestId;
  }
  const fromLocals = res?.locals?.requestId;
  if (typeof fromLocals === 'string' && fromLocals.length > 0) {
    return fromLocals;
  }
  const generated = randomUUID();
  req.requestId = generated;
  if (res) {
    res.locals.requestId = generated;
    if (!res.headersSent) {
      res.setHeader('X-Request-Id', generated);
    }
  }
  return generated;
}

export function requestContextMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const requestId = resolveRequestId(req.headers['x-request-id']);
  req.requestId = requestId;
  res.locals.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  next();
}
