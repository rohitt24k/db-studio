import { Request, Response, NextFunction } from "express";
import * as schemaService from "../services/schema.service";
import { ok } from "../utils/api-response";

export async function listTables(req: Request, res: Response, next: NextFunction) {
  try {
    const schema = (req.query.schema as string) || "public";
    const tables = await schemaService.listTables(schema);
    ok(res, tables);
  } catch (err) {
    next(err);
  }
}

export async function describeTable(req: Request, res: Response, next: NextFunction) {
  try {
    const { tableName } = req.params;
    const schema = (req.query.schema as string) || "public";
    const info = await schemaService.describeTable(tableName, schema);
    ok(res, info);
  } catch (err) {
    next(err);
  }
}
