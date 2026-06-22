import { Request, Response, NextFunction } from "express";
import { AppError } from "../errors";

interface PgError extends Error {
  code?: string;
  detail?: string;
  constraint?: string;
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  let statusCode = 500;
  let message = "Internal server error";

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if ((err as PgError)?.code === "23505") {
    statusCode = 409;
    message = `Unique constraint violation: ${(err as PgError).detail ?? (err as PgError).constraint ?? "duplicate value"}`;
  } else if ((err as PgError)?.code === "23503") {
    statusCode = 409;
    message = `Foreign key violation: ${(err as PgError).detail ?? "referenced row does not exist"}`;
  } else if ((err as PgError)?.code === "42P01") {
    statusCode = 404;
    message = `Table not found: ${(err as Error).message}`;
  } else if ((err as PgError)?.code === "42703") {
    statusCode = 400;
    message = `Column not found: ${(err as Error).message}`;
  } else if (err instanceof Error) {
    if (err.message.includes("No active database connection")) {
      statusCode = 503;
      message = err.message;
    } else {
      console.error("Unexpected error:", err);
      message = err.message;
    }
  }

  res.status(statusCode).json({ success: false, error: message });
}
