import { Router } from "express";
import { listTables, describeTable } from "../controllers/schema.controller";

const SchemaRouter = Router();

SchemaRouter.get("/tables", listTables);
SchemaRouter.get("/tables/:tableName", describeTable);

export { SchemaRouter };
