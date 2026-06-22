import type { User } from "./user.types";

// ── Stage type ───────────────────────────────────────────────────────────────

export type PipelineStageType =
  | "APPLICATION"
  | "SCREENING"
  | "INTERVIEW"
  | "ASSIGNMENT"
  | "OFFER"
  | "HIRED"
  | "CUSTOM";

export const PIPELINE_STAGE_TYPE_LABELS: Record<PipelineStageType, string> = {
  APPLICATION: "Application",
  SCREENING: "Screening",
  INTERVIEW: "Interview",
  ASSIGNMENT: "Assignment",
  OFFER: "Offer",
  HIRED: "Hired",
  CUSTOM: "Custom",
};

export const PIPELINE_STAGE_TYPE_COLORS: Record<
  PipelineStageType,
  { bg: string; text: string; border: string; dot: string }
> = {
  APPLICATION: {
    bg: "bg-gray-50",
    text: "text-gray-700",
    border: "border-gray-200",
    dot: "#64748b",
  },
  SCREENING: {
    bg: "bg-blue-50",
    text: "text-blue-700",
    border: "border-blue-200",
    dot: "#2563eb",
  },
  INTERVIEW: {
    bg: "bg-purple-50",
    text: "text-purple-700",
    border: "border-purple-200",
    dot: "#7c3aed",
  },
  ASSIGNMENT: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
    dot: "#d97706",
  },
  OFFER: {
    bg: "bg-green-50",
    text: "text-green-700",
    border: "border-green-200",
    dot: "#16a34a",
  },
  HIRED: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
    dot: "#059669",
  },
  CUSTOM: {
    bg: "bg-indigo-50",
    text: "text-indigo-700",
    border: "border-indigo-200",
    dot: "#4f46e5",
  },
};

// ── API response DTOs (what the backend returns) ─────────────────────────────

export interface StageAssigneeDto {
  user: Pick<User, "name" | "email" | "_id">;
}

export interface PipelineStageDto {
  _id: string;
  name: string;
  orderIndex: number;
  type: PipelineStageType;
  required: boolean;
  autoAdvance: boolean;
  assignees: StageAssigneeDto[];
}

export interface PipelineDto {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  isActive: boolean;
  isTemplate: boolean;
  sourceTemplate?: string | null;
  organization: string;
  stages: PipelineStageDto[];
  createdAt: string;
  updatedAt: string;
}

// ── Input payloads (what we send to the backend) ─────────────────────────────

export interface StageAssigneeInput {
  user: string;
}

export interface PipelineStageInput {
  name: string;
  orderIndex: number;
  type: PipelineStageType;
  required: boolean;
  autoAdvance: boolean;
  assignees: StageAssigneeInput[];
}

export interface CreatePipelineInput {
  name: string;
  description?: string | null;
  isActive?: boolean;
  stages: PipelineStageInput[];
}

export type UpdatePipelineInput = CreatePipelineInput;
