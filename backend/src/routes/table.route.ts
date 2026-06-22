import { Router } from "express";
import { getRows, insertRow, updateRow, deleteRow } from "../controllers/table.controller";

const TableRouter = Router();

TableRouter.get("/:tableName/rows", getRows);
TableRouter.post("/:tableName/rows", insertRow);
TableRouter.put("/:tableName/rows", updateRow);
TableRouter.delete("/:tableName/rows", deleteRow);

export { TableRouter };
