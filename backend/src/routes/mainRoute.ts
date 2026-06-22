import { Router } from "express";
import { ConnectionRouter } from "./connection.route";
import { SchemaRouter } from "./schema.route";
import { TableRouter } from "./table.route";
import { QueryRouter } from "./query.route";
import { CsvRouter } from "./csv.route";

const MainRouter = Router();

MainRouter.use("/connection", ConnectionRouter);
MainRouter.use("/schema", SchemaRouter);
MainRouter.use("/tables", TableRouter);
MainRouter.use("/query", QueryRouter);
MainRouter.use("/csv", CsvRouter);

export { MainRouter };
