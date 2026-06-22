import { Router } from "express";
import multer from "multer";
import { previewCsv, validateCsv, startCsvImport, getImportStatus } from "../controllers/csv.controller";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

const CsvRouter = Router();

CsvRouter.post("/preview", upload.single("file"), previewCsv);
CsvRouter.post("/validate", validateCsv);
CsvRouter.post("/import", startCsvImport);
CsvRouter.get("/import/status/:taskId", getImportStatus);

export { CsvRouter };
