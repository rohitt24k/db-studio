import { Request, Response, NextFunction } from "express";
import { parseCsvForPreview, validateCsvRows, importCsv } from "../services/csv.service";
import { ok, fail } from "../utils/api-response";
import { CsvColumnMapping, CsvImportTarget } from "../types";
import { taskStore } from "../lib/task-store";

export async function previewCsv(req: Request, res: Response, next: NextFunction) {
  try {
    const file = (req as Request & { file?: Express.Multer.File }).file;
    if (!file) { fail(res, 400, "No CSV file uploaded"); return; }
    const content = file.buffer.toString("utf-8");
    const columns = parseCsvForPreview(content);
    ok(res, { columns });
  } catch (err) {
    next(err);
  }
}

export async function validateCsv(req: Request, res: Response, next: NextFunction) {
  try {
    const { csv, columns } = req.body as { csv: string; columns: CsvColumnMapping[] };
    if (!csv || !columns) { fail(res, 400, "csv and columns are required"); return; }
    const result = validateCsvRows(csv, columns);
    ok(res, result);
  } catch (err) {
    next(err);
  }
}

export function startCsvImport(req: Request, res: Response, next: NextFunction) {
  try {
    const { csv, columns, target, on_error } = req.body as {
      csv: string;
      columns: CsvColumnMapping[];
      target: CsvImportTarget;
      on_error?: "stop" | "skip";
    };
    if (!csv || !columns || !target) {
      fail(res, 400, "csv, columns, and target are required");
      return;
    }

    const task = taskStore.create();
    taskStore.update(task.id, { status: "running" });

    // Respond immediately — client will poll for status
    ok(res, { task_id: task.id });

    setImmediate(async () => {
      try {
        const result = await importCsv(csv, columns, target, on_error ?? "stop", (processed, total, inserted, skipped) => {
          taskStore.update(task.id, { progress: { processed, total, inserted, skipped } });
        });
        taskStore.update(task.id, { status: "completed", result });
      } catch (err) {
        taskStore.update(task.id, {
          status: "failed",
          error: (err as Error).message ?? "Unknown error",
        });
      }
    });
  } catch (err) {
    next(err);
  }
}

export function getImportStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const { taskId } = req.params;
    const task = taskStore.get(taskId);
    if (!task) { fail(res, 404, "Task not found"); return; }
    ok(res, task);
  } catch (err) {
    next(err);
  }
}
