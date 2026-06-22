import { Request, Response, NextFunction } from "express";
import { executeQuery } from "../services/query.service";
import { ok, fail } from "../utils/api-response";

export async function runQuery(req: Request, res: Response, next: NextFunction) {
  try {
    const { sql } = req.body as { sql: string };
    if (!sql || typeof sql !== "string") {
      fail(res, 400, "sql field is required");
      return;
    }
    const result = await executeQuery(sql);
    ok(res, result);
  } catch (err) {
    next(err);
  }
}
