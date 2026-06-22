import { Request, Response, NextFunction } from "express";
import * as tableService from "../services/table.service";
import { ok, created } from "../utils/api-response";

export async function getRows(req: Request, res: Response, next: NextFunction) {
  try {
    const { tableName } = req.params;
    const page = Math.max(1, parseInt((req.query.page as string) || "1", 10));
    const pageSize = Math.min(500, Math.max(1, parseInt((req.query.pageSize as string) || "50", 10)));
    const schema = (req.query.schema as string) || "public";
    const result = await tableService.getTableRows(tableName, page, pageSize, schema);
    ok(res, result);
  } catch (err) {
    next(err);
  }
}

export async function insertRow(req: Request, res: Response, next: NextFunction) {
  try {
    const { tableName } = req.params;
    const schema = (req.query.schema as string) || "public";
    const row = await tableService.insertRow(tableName, req.body as Record<string, unknown>, schema);
    created(res, row);
  } catch (err) {
    next(err);
  }
}

export async function updateRow(req: Request, res: Response, next: NextFunction) {
  try {
    const { tableName } = req.params;
    const schema = (req.query.schema as string) || "public";
    const { primaryKey, data } = req.body as { primaryKey: Record<string, unknown>; data: Record<string, unknown> };
    const row = await tableService.updateRow(tableName, primaryKey, data, schema);
    ok(res, row);
  } catch (err) {
    next(err);
  }
}

export async function deleteRow(req: Request, res: Response, next: NextFunction) {
  try {
    const { tableName } = req.params;
    const schema = (req.query.schema as string) || "public";
    const primaryKey = req.body as Record<string, unknown>;
    await tableService.deleteRow(tableName, primaryKey, schema);
    ok(res, { deleted: true });
  } catch (err) {
    next(err);
  }
}
