import { Request, Response } from "express";
import { PORT } from "../config/app-config";
import { isConnected } from "../lib/db";
import { ok } from "../utils/api-response";

const TOOL_NAMES = [
  "list_tables",
  "describe_table",
  "query",
  "insert_row",
  "update_row",
  "delete_row",
  "execute_ddl",
  "import_csv",
];

export function getMcpInfo(req: Request, res: Response) {
  ok(res, {
    endpoint: `http://localhost:${PORT}/mcp`,
    transport: "streamable-http",
    method: "POST",
    tools: TOOL_NAMES,
    db_connected: isConnected(),
    usage: "Send MCP JSON-RPC requests to POST /mcp. Include mcp-session-id header for stateful sessions.",
  });
}
