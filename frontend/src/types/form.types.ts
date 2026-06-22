import type { BlockInstance } from "./block.types";

export type FormType = "job_application" | "assignment_submission";

export interface FormSettings {
  title: string;
  description?: string;
  submitButtonText: string;
  successMessage: string;
  showProgressBar?: boolean;
}

export interface FormSchema {
  id: string;
  settings: FormSettings;
  blocks: BlockInstance[];
  formType: FormType;
  blocksCount?: number;
  isPublished?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type FormValues = Record<string, unknown>;
