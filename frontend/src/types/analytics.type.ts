// ==================== Job Post Analytics Types ====================

export interface JobPostSubmissionStats {
  total: number;
  byStatus: Record<string, number>;
  byDay: Array<{ date: string; count: number }>;
  completionRate: number;
  averageCompletionTimeSeconds: number | null;
  uniqueSubmitters: number;
}

export interface JobPostAssignmentStats {
  total: number;
  byStatus: Record<string, number>;
  completedCount: number;
  averageScore: number | null;
  onTimeSubmissionRate: number;
  overdueCount: number;
}

export interface JobPostPipelineStats {
  totalCandidates: number;
  activeCandidates: number;
  rejectedCandidates: number;
  byStage: Array<{
    stageId: string;
    stageName: string;
    stageType: string;
    count: number;
    averageTimeInStage: number | null;
  }>;
  skillMatchDistribution: {
    strongMatch: number;
    partialMatch: number;
    belowThreshold: number;
    noData: number;
  };
  averageOverallScore: number | null;
  averageSkillMatchScore: number | null;
}

export interface JobPostConversionFunnel {
  stage: string;
  stageType: string;
  count: number;
  percentageFromPrevious: number | null;
}

export interface JobPostAnalyticsResponse {
  jobPostId: string;
  jobPostTitle: string;
  period: {
    startDate: string;
    endDate: string;
  };
  submissions: JobPostSubmissionStats;
  assignments: JobPostAssignmentStats;
  pipeline: JobPostPipelineStats;
  conversionFunnel: JobPostConversionFunnel[];
  generatedAt: string;
}

// ==================== Organization Analytics Types ====================

export interface OrganizationSummary {
  totalJobPosts: number;
  activeJobPosts: number;
  draftJobPosts: number;
  expiredJobPosts: number;
  totalSubmissions: number;
  totalCandidates: number;
  totalAssignments: number;
  overallCompletionRate: number;
  overallHireRate: number;
}

export interface OrganizationJobPostOverview {
  jobPostId: string;
  title: string;
  status: string;
  totalSubmissions: number;
  activeCandidates: number;
  completionRate: number;
  averageScore: number | null;
  createdAt: string;
}

export interface OrganizationSubmissionStats {
  total: number;
  byJobPost: Array<{
    jobPostId: string;
    jobPostTitle: string;
    count: number;
    percentage: number;
  }>;
  byStatus: Record<string, number>;
  byDay: Array<{ date: string; count: number }>;
  averageCompletionTimeSeconds: number | null;
  uniqueSubmitters: number;
  submissionVelocity: {
    last7Days: number;
    last30Days: number;
    last90Days: number;
  };
}

export interface OrganizationPipelineOverview {
  totalCandidates: number;
  activeCandidates: number;
  rejectedCandidates: number;
  hiredCandidates: number;
  byStage: Array<{
    stageId: string;
    stageName: string;
    stageType: string;
    count: number;
    percentage: number;
  }>;
  averageTimeToHireDays: number | null;
  averageStageTransitionTime: Record<string, number | null>;
}

export interface OrganizationAssignmentStats {
  total: number;
  completed: number;
  pending: number;
  overdue: number;
  averageScore: number | null;
  scoreDistribution: {
    excellent: number;
    good: number;
    average: number;
    belowAverage: number;
  };
  completionRate: number;
}

export interface OrganizationSkillAnalytics {
  topMatchedSkills: Array<{
    skillId: string;
    skillName: string;
    matchCount: number;
    percentage: number;
  }>;
  topMissingSkills: Array<{
    skillId: string;
    skillName: string;
    missingCount: number;
    percentage: number;
  }>;
  skillMatchRate: number;
  averageMatchScore: number | null;
}

export interface OrganizationRecruiterPerformance {
  recruiterId: string;
  recruiterName: string;
  candidatesManaged: number;
  averageScoreGiven: number | null;
  candidatesHired: number;
  averageTimeToHire: number | null;
}

export interface OrganizationAnalyticsResponse {
  organizationId: string;
  period: {
    startDate: string;
    endDate: string;
  };
  summary: OrganizationSummary;
  submissions: OrganizationSubmissionStats;
  pipeline: OrganizationPipelineOverview;
  assignments: OrganizationAssignmentStats;
  skills: OrganizationSkillAnalytics;
  recruiters: OrganizationRecruiterPerformance[];
  generatedAt: string;
}

// ==================== Paginated Job Posts Response ====================

export interface OrganizationJobPostsPagedResponse {
  data: OrganizationJobPostOverview[];
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
  nextPage: number | null;
  prevPage: number | null;
  totalObjects: number;
}

// ==================== Query Options ====================

export interface AnalyticsQueryOptions {
  startDate?: string;
  endDate?: string;
}
