import { Router } from "express";
import { runQuery } from "../controllers/query.controller";

const QueryRouter = Router();

QueryRouter.post("/", runQuery);

export { QueryRouter };
