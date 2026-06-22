import { randomUUID } from "crypto";
import { CsvImportResult as ImportResult } from "../types";

export type TaskStatus = "pending" | "running" | "completed" | "failed";

export interface TaskProgress {
  total: number;
  processed: number;
  inserted: number;
  skipped: number;
}

export interface ImportTask {
  id: string;
  status: TaskStatus;
  progress: TaskProgress;
  result?: ImportResult;
  error?: string;
  created_at: number;
}

const TWO_HOURS = 2 * 60 * 60 * 1000;

class TaskStore {
  private store = new Map<string, ImportTask>();

  private evictStale() {
    const cutoff = Date.now() - TWO_HOURS;
    for (const [id, t] of this.store) {
      if (t.created_at < cutoff) this.store.delete(id);
    }
  }

  create(): ImportTask {
    this.evictStale();
    const task: ImportTask = {
      id: randomUUID(),
      status: "pending",
      progress: { total: 0, processed: 0, inserted: 0, skipped: 0 },
      created_at: Date.now(),
    };
    this.store.set(task.id, task);
    return task;
  }

  get(id: string): ImportTask | undefined {
    return this.store.get(id);
  }

  update(id: string, patch: Partial<Omit<ImportTask, "id" | "created_at">>): void {
    const task = this.store.get(id);
    if (!task) return;
    if (patch.progress) task.progress = { ...task.progress, ...patch.progress };
    if (patch.status !== undefined) task.status = patch.status;
    if (patch.result !== undefined) task.result = patch.result;
    if (patch.error !== undefined) task.error = patch.error;
  }
}

export const taskStore = new TaskStore();
