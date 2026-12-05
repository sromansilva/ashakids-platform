import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { getRequestId } from './request-context.middleware.js';

const SAFE_ERROR_CODE_PATTERN = /^[A-Za-z0-9_.-]{1,32}$/;

function getSafeErrorName(err: unknown): string {
  if (err && typeof err === 'object' && 'name' in err && typeof err.name === 'string') {
    const sanitized = err.name.replace(/[^A-Za-z0-9_.-]/g, '').slice(0, 64);
    if (sanitized.length > 0) {
      return sanitized;
    }
  }
  return 'Error';
}

function getSafeErrorCode(err: unknown): string | undefined {
  if (err && typeof err === 'object' && 'code' in err && typeof err.code === 'string') {
    const trimmed = err.code.trim();
    if (SAFE_ERROR_CODE_PATTERN.test(trimmed)) {
      return trimmed;
    }
  }
  return undefined;
}

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const requestId = getRequestId(req, res);
  if (!res.headersSent) {
    res.setHeader('X-Request-Id', requestId);
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Error de validación en la petición.',
      detalles: err.issues.map((e) => ({
        campo: e.path.join('.'),
        mensaje: e.message,
      })),
      requestId,
    });
    return;
  }

  const requestedStatus = (err as { status?: unknown }).status;
  const statusCode =
    typeof requestedStatus === 'number' &&
    Number.isInteger(requestedStatus) &&
    requestedStatus >= 400 &&
    requestedStatus <= 599
      ? requestedStatus
      : 500;

  if (statusCode < 500) {
    res.status(statusCode).json({
      error: err.message,
      mensaje: err.message,
      detail: err.message,
      message: err.message,
      requestId,
    });
    return;
  }

  const code = getSafeErrorCode(err);
  console.error(
    '[API Error]',
    JSON.stringify({
      requestId,
      category: 'server_error',
      status: statusCode,
      errorName: getSafeErrorName(err),
      ...(code ? { code } : {}),
    })
  );

  res.status(statusCode).json({
    error: 'Error interno del servidor.',
    requestId,
  });
}

export function notFoundHandler(req: Request, res: Response): void {
  const requestId = getRequestId(req, res);
  if (!res.headersSent) {
    res.setHeader('X-Request-Id', requestId);
  }
  res.status(404).json({
    error: 'Ruta no encontrada.',
    requestId,
  });
}

