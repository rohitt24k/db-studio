// =============================================================================
// Skill / AI Analysis Types — mirrors backend DTOs
// =============================================================================

export interface NormalisedSkillEntry {
  id: string;
  name: string;
  type: "hard" | "soft" | "common";
  confidence: number | null;
  source: "resume" | "form" | "manual";
}

export interface SkillMatchSnapshot {
  matchScore: number;
  matchedSkills: NormalisedSkillEntry[];
  missingSkills: NormalisedSkillEntry[];
  extraSkills: NormalisedSkillEntry[];
  recommendation: "strong_match" | "partial_match" | "below_threshold";
  computedAt: string;
}

export interface ParsedProfile {
  name: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  linkedinUrl: string | null;
  portfolioUrl: string | null;
  cvFileUrl: string | null;
  resumeText: string | null;
  currentTitle: string | null;
  totalExperienceYears: number | null;
  highestDegree: string | null;
  extractionStatus: "pending" | "processing" | "done" | "failed";
  extractionError: string | null;
  extractedAt: string | null;
}

export interface AIAnalysis {
  communicationScore: number | null;
  problemSolvingEvidence: boolean | null;
  summary: string | null;
  tags: string[];
  analysedAt: string | null;
}

// ─── Request types ────────────────────────────────────────────────────────────

export interface ExtractJobSkillsRequest {
  description: string;
  confidenceThreshold?: number;
}

export interface MatchApplicationsRequest {
  applicationIds: string[];
  minMatchPercent?: number;
}

export interface FilterApplicationsQuery {
  minMatchPercent?: number;
  requiredSkillIds?: string[];
  stage?: string;
  page?: number;
  limit?: number;
}

export interface AutoFilterRequest {
  dryRun?: boolean;
}

export interface ProcessApplicationRequest {
  submissionId: string;
  jobTitle: string;
  cvFileUrl?: string;
  resumeText?: string;
  confidenceThreshold?: number;
}

// ─── Response types ───────────────────────────────────────────────────────────

export interface ExtractJobSkillsResponse {
  jobId: string;
  requiredSkills: NormalisedSkillEntry[];
  preferredSkills: NormalisedSkillEntry[];
  totalFound: number;
}

export interface ProcessApplicationResponse {
  applicationId: string;
  parsedProfile: ParsedProfile;
  extractedSkills: NormalisedSkillEntry[];
  skillMatch: Partial<SkillMatchSnapshot> | null;
  aiAnalysis: AIAnalysis;
  extractionSource: "form_and_cv" | "cv_only" | "form_only" | "none";
}

export interface ApplicationMatchResult {
  applicationId: string;
  submitterName: string | null;
  submitterEmail: string | null;
  matchScore: number;
  matchedSkills: NormalisedSkillEntry[];
  missingSkills: NormalisedSkillEntry[];
  extraSkills: NormalisedSkillEntry[];
  recommendation: "strong_match" | "partial_match" | "below_threshold";
}

export interface SkillGapResponse {
  applicationId: string;
  jobId: string;
  matchScore: number | null;
  missingSkills: NormalisedSkillEntry[];
  relatedSuggestedSkills: Array<{
    skill: NormalisedSkillEntry;
    relevanceTo: string;
    relevanceScore: number;
  }>;
}

export interface AutoFilterResponse {
  jobId: string;
  dryRun: boolean;
  totalApplications: number;
  advanced: number;
  rejected: number;
  results: ApplicationMatchResult[];
}
