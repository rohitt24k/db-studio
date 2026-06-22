import { Request, Response, NextFunction } from "express";
import { connect, disconnect, isConnected } from "../lib/db";
import { ok, fail } from "../utils/api-response";

export async function getStatus(req: Request, res: Response) {
  ok(res, { connected: isConnected() });
}

export async function connectDb(req: Request, res: Response, next: NextFunction) {
  try {
    const { connectionString, host, port, database, user, password } = req.body as Record<string, string>;

    let connStr = connectionString;
    if (!connStr) {
      if (!host || !database) {
        fail(res, 400, "Provide connectionString or host+database fields");
        return;
      }
      const p = port || "5432";
      const u = user ? `${encodeURIComponent(user)}${password ? `:${encodeURIComponent(password)}` : ""}@` : "";
      connStr = `postgresql://${u}${host}:${p}/${database}`;
    }

    await connect(connStr);
    ok(res, { connected: true });
  } catch (err) {
    next(err);
  }
}

export async function disconnectDb(req: Request, res: Response, next: NextFunction) {
  try {
    await disconnect();
    ok(res, { connected: false });
  } catch (err) {
    next(err);
  }
}
