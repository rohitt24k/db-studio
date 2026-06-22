// =============================================================================
// Workflow Builder Types
// =============================================================================

export type WorkflowStageType =
  | "application" // Auto: candidates land here
  | "screening" // Manual review
  | "interview" // Interview round (phone/technical/behavioral/etc)
  | "assignment" // Take-home assignment
  | "offer" // Offer stage
  | "hired" // Final hired stage
  | "custom"; // Custom stage

export const STAGE_TYPE_LABELS: Record<WorkflowStageType, string> = {
  application: "Application",
  screening: "Screening",
  interview: "Interview",
  assignment: "Assignment",
  offer: "Offer",
  hired: "Hired",
  custom: "Custom",
};

export const STAGE_TYPE_COLORS: Record<
  WorkflowStageType,
  { bg: string; text: string; border: string; dot: string }
> = {
  application: {
    bg: "bg-gray-50",
    text: "text-gray-700",
    border: "border-gray-200",
    dot: "#64748b",
  },
  screening: {
    bg: "bg-blue-50",
    text: "text-blue-700",
    border: "border-blue-200",
    dot: "#2563eb",
  },
  interview: {
    bg: "bg-purple-50",
    text: "text-purple-700",
    border: "border-purple-200",
    dot: "#7c3aed",
  },
  assignment: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
    dot: "#d97706",
  },
  offer: {
    bg: "bg-green-50",
    text: "text-green-700",
    border: "border-green-200",
    dot: "#16a34a",
  },
  hired: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
    dot: "#059669",
  },
  custom: {
    bg: "bg-indigo-50",
    text: "text-indigo-700",
    border: "border-indigo-200",
    dot: "#4f46e5",
  },
};

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: string; // e.g. "Recruiter", "Engineering Manager", "CTO"
  avatarUrl?: string;
}

export interface AssignmentConfig {
  title: string;
  instructions: string;
  deadlineHours: number; // hours to complete
  attachmentUrl?: string; // link to assignment file
}

export interface SchedulingConfig {
  mode: "recruiter_assigns" | "candidate_picks"; // who picks the slot
  durationMinutes: number;
  interviewLink?: string;
}

export interface WorkflowStage {
  id: string;
  name: string;
  type: WorkflowStageType;
  order: number;
  assignedMembers: TeamMember[];
  schedulingConfig?: SchedulingConfig; // only for interview stages
  assignmentConfig?: AssignmentConfig; // only for assignment stages
  isRequired: boolean;
  autoMoveOnPass: boolean; // auto-advance when all interviewers pass
}

export interface Workflow {
  id: string;
  name: string;
  description?: string;
  stages: WorkflowStage[];
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

// Candidate activity/remarks for team collaboration
export type ActivityType =
  | "comment"
  | "stage_move"
  | "score_update"
  | "tag_added"
  | "scheduled"
  | "assignment_sent"
  | "assignment_submitted"
  | "rejected";

export interface CandidateActivity {
  id: string;
  candidateId: string;
  type: ActivityType;
  authorName: string;
  authorRole: string;
  content: string;
  stageId?: string;
  stageName?: string;
  createdAt: string;
}

// Assignment tracking
export type AssignmentStatus =
  | "sent"
  | "in_progress"
  | "submitted"
  | "reviewed"
  | "expired";

export interface CandidateAssignment {
  id: string;
  candidateId: string;
  candidateName: string;
  jobTitle: string;
  assignmentTitle: string;
  status: AssignmentStatus;
  sentAt: string;
  dueAt: string;
  submittedAt?: string;
  reviewedAt?: string;
  reviewerName?: string;
  score?: number; // 0-100
  timeTakenMinutes?: number;
  remarks?: string;
}
