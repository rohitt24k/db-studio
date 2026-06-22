// ==================== Enums ====================

export type PoolType = "talent" | "pipeline" | "sourced";
export type PoolStatus = "active" | "archived";
export type PoolVisibility = "private" | "team" | "public";
export type MemberStage =
  | "new"
  | "screening"
  | "interviewing"
  | "offered"
  | "rejected"
  | "on_hold";
export type PoolSource = "manual" | "imported";

// ==================== Sub-document ====================

export interface PoolMemberDto {
  candidate: CandidateDto | string;
  stage: MemberStage;
  addedBy: { _id: string; name: string; email: string } | string;
  addedAt: string;
  notes?: string;
}

// ==================== Pool DTO ====================

export interface CandidatePoolDto {
  _id: string;
  name: string;
  slug: string;
  poolType: PoolType;
  status: PoolStatus;
  description?: string;
  color?: string;
  icon?: string;

  // Ownership
  owner: { _id: string; name: string; email: string } | string;
  collaborators?: { _id: string; name: string; email: string }[];
  visibility: PoolVisibility;
  department?: string;

  // Filtering
  jobRoles?: string[];
  requiredSkills?: string[];
  minExperience?: number;
  maxExperience?: number;
  locationPreferences?: string[];

  // Embedded members
  members?: PoolMemberDto[];
  count?: number;

  // Linked jobs
  linkedJobs?: string[];

  // Metadata
  source: PoolSource;
  organization: string;
  createdAt: string;
  updatedAt: string;
}

// ==================== Candidate DTO ====================

export interface CandidateDto {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  location?: string;
  score?: number;
  lastRole?: string;
  appliedFor?: string;
  appliedAt?: string;
  stage?: string;
  tags?: string[];
  pools?: string[];
  education?: string;
  summary?: string;
  createdAt: string;
  updatedAt: string;
}

// ==================== Input Types ====================

export interface CreateCandidatePoolInput {
  name: string;
  poolType?: PoolType;
  description?: string;
  color?: string;
  icon?: string;
  visibility?: PoolVisibility;
  department?: string;
  jobRoles?: string[];
  requiredSkills?: string[];
  minExperience?: number;
  maxExperience?: number;
  locationPreferences?: string[];
  source?: PoolSource;
}

export interface UpdateCandidatePoolInput extends Partial<CreateCandidatePoolInput> {
  status?: PoolStatus;
  collaborators?: string[];
  linkedJobs?: string[];
}

export interface CreateCandidateInput {
  name: string;
  email: string;
  phone?: string;
  location?: string;
  score?: number;
  lastRole?: string;
  appliedFor?: string;
  appliedAt?: string;
  stage?: string;
  tags?: string[];
  pools?: string[];
  education?: string;
  summary?: string;
}

export type UpdateCandidateInput = Partial<CreateCandidateInput>;

export interface AddMemberInput {
  candidateId: string;
  stage?: MemberStage;
  notes?: string;
}

export interface SendJobEmailInput {
  subject: string;
  message: string;
}
