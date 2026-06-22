import { Router } from "express";
import { getStatus, connectDb, disconnectDb } from "../controllers/connection.controller";

const ConnectionRouter = Router();

ConnectionRouter.get("/status", getStatus);
ConnectionRouter.post("/connect", connectDb);
ConnectionRouter.post("/disconnect", disconnectDb);

export { ConnectionRouter };
