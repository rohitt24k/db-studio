import { Router, Request, Response } from "express";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpServer } from "../mcp/server";
import { getMcpInfo } from "../controllers/mcp.controller";

const McpRouter = Router();

McpRouter.get("/info", getMcpInfo);

McpRouter.post("/", async (req: Request, res: Response) => {
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  const server = createMcpServer();
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
  res.on("finish", () => server.close().catch(() => {}));
});

McpRouter.get("/", async (req: Request, res: Response) => {
  res.status(405).json({ success: false, error: "Use POST /mcp for MCP requests" });
});

export { McpRouter };
