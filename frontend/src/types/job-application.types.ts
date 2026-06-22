// =============================================================================
// Job Application Types
// =============================================================================

export type JobStatus = "active" | "closed" | "draft";
export type JobType = "full_time" | "part_time" | "contract" | "internship";
export type StageType =
  | "applied"
  | "screening"
  | "assessment"
  | "interview"
  | "offer"
  | "hired";
export type ApplicantDecision = "pending" | "passed" | "rejected" | "on_hold";
export type TagSource = "ai" | "platform" | "manual";

export const JOB_TYPE_LABELS: Record<JobType, string> = {
  full_time: "Full Time",
  part_time: "Part Time",
  contract: "Contract",
  internship: "Internship",
};

export const STAGE_TYPE_LABELS: Record<StageType, string> = {
  applied: "Applied",
  screening: "Screening",
  assessment: "Assessment",
  interview: "Interview",
  offer: "Offer",
  hired: "Hired",
};

export interface ApplicantTag {
  label: string;
  color: string;
  source: TagSource;
}

export interface Education {
  degree: string;
  institution: string;
  year: string;
}

export interface Experience {
  company: string;
  role: string;
  duration: string;
  description: string;
}

export interface PipelineStage {
  id: string;
  name: string;
  type: StageType;
  order: number;
}

export interface Applicant {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatarUrl: string | null;
  score: number; // 0–100 normalized
  summary: string; // short AI-generated or recruiter summary
  tags: ApplicantTag[];
  currentStageId: string;
  decision: ApplicantDecision;
  appliedAt: string;
  resumeUrl: string | null;
  education: Education[];
  experience: Experience[];
}

export interface Job {
  id: string;
  title: string;
  department: string;
  location: string;
  type: JobType;
  status: JobStatus;
  applicantCount: number;
  postedAt: string;
  closingDate: string;
  stages: PipelineStage[];
}
