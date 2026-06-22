import { Response } from "express";

export function ok(res: Response, data?: unknown): void {
  res.status(200).json({ success: true, data });
}

export function created(res: Response, data?: unknown): void {
  res.status(201).json({ success: true, data });
}

export function fail(res: Response, statusCode: number, error: string): void {
  res.status(statusCode).json({ success: false, error });
}
