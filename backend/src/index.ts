import express from "express";
import cors from "cors";
import morgan from "morgan";
import { config } from "dotenv";
config();

import { PORT, FRONTEND_URL, NODE_ENV } from "./config/app-config";
import { MainRouter } from "./routes/mainRoute";
import { McpRouter } from "./routes/mcp.route";
import { errorHandler } from "./middlewares/error.middleware";

const app = express();

app.use(cors({ origin: FRONTEND_URL, credentials: true }));
app.use(express.json({ limit: "50mb" }));
if (NODE_ENV === "development") app.use(morgan("dev"));

app.use("/api/v1", MainRouter);
app.use("/mcp", McpRouter);

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`DB Studio backend running on http://localhost:${PORT}`);
  console.log(`MCP endpoint: http://localhost:${PORT}/mcp`);
  console.log(`MCP info:     http://localhost:${PORT}/mcp/info`);
});
