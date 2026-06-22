// =============================================================================
// Job Post Types (Server-Driven Template Architecture)
// =============================================================================

// --- Enums ---
export type EmploymentType =
  | "full_time"
  | "part_time"
  | "contract"
  | "internship"
  | "freelance";
export type WorkMode = "remote" | "onsite" | "hybrid";
export type Currency = "USD" | "EUR" | "GBP" | "INR" | "AUD";

export type SeniorityLevel =
  | "intern"
  | "entry"
  | "mid"
  | "senior"
  | "staff"
  | "lead"
  | "manager"
  | "director"
  | "vp"
  | "c_level";

export type DegreeLevel =
  | "any"
  | "high_school"
  | "associate"
  | "bachelor"
  | "master"
  | "phd";

export const SENIORITY_LEVEL_LABELS: Record<SeniorityLevel, string> = {
  intern: "Intern",
  entry: "Entry Level",
  mid: "Mid Level",
  senior: "Senior",
  staff: "Staff",
  lead: "Lead",
  manager: "Manager",
  director: "Director",
  vp: "VP",
  c_level: "C-Level",
};

export const DEGREE_LEVEL_LABELS: Record<DegreeLevel, string> = {
  any: "Any",
  high_school: "High School",
  associate: "Associate",
  bachelor: "Bachelor's Degree",
  master: "Master's Degree",
  phd: "PhD / Doctorate",
};

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  full_time: "Full Time",
  part_time: "Part Time",
  contract: "Contract",
  internship: "Internship",
  freelance: "Freelance",
};

export const WORK_MODE_LABELS: Record<WorkMode, string> = {
  remote: "Remote",
  onsite: "On-site",
  hybrid: "Hybrid",
};

export const CURRENCY_OPTIONS: { label: string; value: Currency }[] = [
  { label: "$ USD", value: "USD" },
  { label: "€ EUR", value: "EUR" },
  { label: "£ GBP", value: "GBP" },
  { label: "₹ INR", value: "INR" },
  { label: "A$ AUD", value: "AUD" },
];

export const JOB_CATEGORY_OPTIONS = [
  "Engineering",
  "Design",
  "Marketing",
  "Sales",
  "Product",
  "Human Resources",
  "Finance",
  "Operations",
  "Customer Support",
  "Legal",
  "Data Science",
  "DevOps",
  "Other",
] as const;

// --- Categorized Skills ---
export interface SkillEntry {
  name: string;
  proficiency?: "beginner" | "intermediate" | "advanced" | "expert";
}

export interface CategorizedSkills {
  mustHave: string[];
  goodToHave: string[];
  technical: SkillEntry[];
  soft: string[];
}

// --- Category → Skill Suggestions ---
export const SKILL_SUGGESTIONS_BY_CATEGORY: Record<
  string,
  {
    mustHave: string[];
    goodToHave: string[];
    technical: string[];
    soft: string[];
  }
> = {
  Engineering: {
    mustHave: ["JavaScript", "TypeScript", "React", "Node.js", "Git"],
    goodToHave: ["Docker", "AWS", "CI/CD", "GraphQL", "Redis"],
    technical: [
      "Python",
      "Java",
      "Go",
      "SQL",
      "MongoDB",
      "PostgreSQL",
      "Kubernetes",
      "REST APIs",
      "Next.js",
      "Vue.js",
    ],
    soft: [
      "Problem Solving",
      "Team Collaboration",
      "Communication",
      "Code Review",
      "Mentoring",
    ],
  },
  Design: {
    mustHave: ["Figma", "UI Design", "UX Research", "Prototyping"],
    goodToHave: ["Adobe XD", "Sketch", "Illustrator", "After Effects"],
    technical: [
      "Design Systems",
      "Wireframing",
      "User Testing",
      "Accessibility",
      "Responsive Design",
      "HTML/CSS",
    ],
    soft: [
      "Creativity",
      "Attention to Detail",
      "Stakeholder Management",
      "Presentation Skills",
    ],
  },
  Marketing: {
    mustHave: ["Content Marketing", "SEO", "Google Analytics", "Social Media"],
    goodToHave: ["Paid Ads", "HubSpot", "Mailchimp", "A/B Testing"],
    technical: [
      "Google Ads",
      "Meta Ads",
      "Copywriting",
      "Email Marketing",
      "Marketing Automation",
    ],
    soft: [
      "Creativity",
      "Data-Driven Thinking",
      "Communication",
      "Project Management",
    ],
  },
  Sales: {
    mustHave: [
      "CRM Software",
      "Lead Generation",
      "Pipeline Management",
      "Cold Outreach",
    ],
    goodToHave: ["Salesforce", "HubSpot", "LinkedIn Sales Navigator"],
    technical: [
      "Revenue Forecasting",
      "Contract Negotiation",
      "Demo Skills",
      "Territory Planning",
    ],
    soft: [
      "Persuasion",
      "Active Listening",
      "Resilience",
      "Relationship Building",
    ],
  },
  Product: {
    mustHave: [
      "Product Strategy",
      "User Research",
      "Roadmap Planning",
      "Agile",
    ],
    goodToHave: ["Jira", "Mixpanel", "SQL", "A/B Testing"],
    technical: [
      "PRD Writing",
      "Wireframing",
      "Data Analysis",
      "Market Research",
    ],
    soft: [
      "Leadership",
      "Stakeholder Management",
      "Decision Making",
      "Communication",
    ],
  },
  "Human Resources": {
    mustHave: ["Recruiting", "HRIS", "Employee Relations", "Compliance"],
    goodToHave: ["Workday", "BambooHR", "ATS Systems"],
    technical: [
      "Compensation Analysis",
      "Benefits Administration",
      "Training & Development",
    ],
    soft: [
      "Empathy",
      "Confidentiality",
      "Conflict Resolution",
      "Communication",
    ],
  },
  Finance: {
    mustHave: ["Financial Analysis", "Excel", "Accounting", "Budgeting"],
    goodToHave: ["SAP", "QuickBooks", "Tableau", "Power BI"],
    technical: [
      "Financial Modeling",
      "Forecasting",
      "Audit",
      "Tax Planning",
      "ERP Systems",
    ],
    soft: [
      "Analytical Thinking",
      "Attention to Detail",
      "Communication",
      "Integrity",
    ],
  },
  "Data Science": {
    mustHave: ["Python", "SQL", "Machine Learning", "Statistics"],
    goodToHave: ["TensorFlow", "PyTorch", "Spark", "Cloud ML"],
    technical: [
      "Data Visualization",
      "NLP",
      "Deep Learning",
      "A/B Testing",
      "R",
      "Pandas",
    ],
    soft: [
      "Analytical Thinking",
      "Communication",
      "Problem Solving",
      "Curiosity",
    ],
  },
  DevOps: {
    mustHave: ["Docker", "Kubernetes", "CI/CD", "Linux", "AWS"],
    goodToHave: ["Terraform", "Ansible", "Prometheus", "Grafana"],
    technical: ["GCP", "Azure", "Jenkins", "GitLab CI", "Helm", "Networking"],
    soft: [
      "Problem Solving",
      "Automation Mindset",
      "Documentation",
      "Collaboration",
    ],
  },
};

// Fallback suggestions for categories not mapped
export const DEFAULT_SKILL_SUGGESTIONS = {
  mustHave: [
    "Communication",
    "Problem Solving",
    "Microsoft Office",
    "Team Work",
  ],
  goodToHave: [
    "Project Management",
    "Data Analysis",
    "Presentation",
    "Research",
  ],
  technical: ["Excel", "Google Workspace", "CRM", "ERP", "SQL"],
  soft: ["Leadership", "Time Management", "Adaptability", "Critical Thinking"],
};

// --- Benefits by Category ---
export const BENEFITS_BY_CATEGORY: Record<string, string[]> = {
  Healthcare: [
    "Health Insurance",
    "Dental & Vision",
    "Mental Health Support",
    "Life Insurance",
    "HSA/FSA",
  ],
  Financial: [
    "401(k) Match",
    "Stock Options",
    "Performance Bonus",
    "Profit Sharing",
    "Relocation Assistance",
  ],
  Lifestyle: [
    "Remote Work",
    "Flexible Hours",
    "Unlimited PTO",
    "Paid Time Off",
    "Sabbatical Leave",
    "Parental Leave",
  ],
  Development: [
    "Learning Budget",
    "Conference Attendance",
    "Certification Reimbursement",
    "Mentorship Program",
  ],
  Workplace: [
    "Free Meals",
    "Gym Membership",
    "Commute Allowance",
    "Home Office Setup",
    "Company Retreats",
  ],
};

// --- Pipeline Assignment Config (per stage) ---
export interface PipelineAssignmentConfig {
  stageId: string;
  stageName: string;
  title: string;
  description: string;
  deadlineDays: number | null;
  submissionFormId: string;
  emailTemplateId: string;
  autoSend: boolean;
  assignees: string[];
}

// --- Template Section (server-driven UI) ---
export interface JobPostSection {
  id: string;
  label: string;
  description: string;
  icon: string;
  enabled: boolean;
  required: boolean;
  order: number;
}

// --- Validation ---
export interface SectionValidation {
  isComplete: boolean;
  errors: string[];
}

export type ValidationState = Record<string, SectionValidation>;

// --- Job Post Data Shape ---
export interface JobPostData {
  // Basic Info (required section)
  title: string;
  category: string;
  type: EmploymentType;
  workMode: WorkMode;
  location: string;
  department: string;
  seniorityLevel: SeniorityLevel;

  // Description (required section)
  description: string;
  descriptionMode: "structured" | "freeform";

  // Compensation
  currency: Currency;
  hasSalaryRange: boolean;
  minSalary: number | null;
  maxSalary: number | null;
  benefits: string[];

  // Requirements & Skills (categorized)
  skills: CategorizedSkills;
  hasExperienceRange: boolean;
  minExperience: number | null;
  maxExperience: number | null;

  // Education
  minDegree: DegreeLevel;
  preferredFields: string[];
  certifications: string[];

  // Pipeline
  pipelineId: string;

  // Form link
  formId: string;

  // Application settings
  application: string;
  hasExpiryDate: boolean;
  expiryDate: string | null;

  // Pipeline per-stage assignment configs
  pipelineAssignments: PipelineAssignmentConfig[];

  // Verification
  isVerifiedJob: boolean;

  // Status
  expired: boolean;
}

export const DEFAULT_JOB_POST_DATA: JobPostData = {
  title: "",
  category: "",
  type: "full_time",
  workMode: "onsite",
  location: "",
  department: "",
  seniorityLevel: "mid",
  description: "",
  descriptionMode: "structured",
  currency: "USD",
  hasSalaryRange: false,
  minSalary: null,
  maxSalary: null,
  benefits: [],
  skills: {
    mustHave: [],
    goodToHave: [],
    technical: [],
    soft: [],
  },
  hasExperienceRange: false,
  minExperience: null,
  maxExperience: null,
  minDegree: "any",
  preferredFields: [],
  certifications: [],
  pipelineId: "",
  formId: "",
  application: "",
  hasExpiryDate: false,
  expiryDate: null,
  pipelineAssignments: [],
  isVerifiedJob: false,
  expired: false,
};

// --- Job Post Score ---
export function calculateJobPostScore(data: JobPostData): {
  score: number;
  tips: string[];
} {
  let score = 0;
  const tips: string[] = [];

  // Title (10 pts)
  if (data.title.trim()) {
    score += 10;
  } else {
    tips.push("Add a job title");
  }

  // Description (20 pts)
  const descText = data.description.replace(/<[^>]*>/g, "").trim();
  const wordCount = descText.split(/\s+/).filter(Boolean).length;
  if (wordCount >= 300) {
    score += 20;
  } else if (wordCount >= 100) {
    score += 12;
    tips.push(
      "Expand your job description to 300+ words for better engagement",
    );
  } else if (wordCount > 0) {
    score += 5;
    tips.push("Job descriptions with 300+ words get 2x more applications");
  } else {
    tips.push("Add a detailed job description");
  }

  // Category (5 pts)
  if (data.category) score += 5;
  else tips.push("Select a job category");

  // Seniority (5 pts)
  if (data.seniorityLevel) score += 5;

  // Location (5 pts)
  if (data.location.trim()) score += 5;
  else tips.push("Add a location to reach relevant candidates");

  // Salary (15 pts)
  if (data.hasSalaryRange && data.minSalary && data.maxSalary) {
    score += 15;
  } else {
    tips.push("Jobs with salary ranges get 40% more applications");
  }

  // Skills (15 pts)
  const totalSkills =
    data.skills.mustHave.length +
    data.skills.goodToHave.length +
    data.skills.technical.length +
    data.skills.soft.length;
  if (totalSkills >= 5) {
    score += 15;
  } else if (totalSkills > 0) {
    score += 8;
    tips.push("Add at least 5 skills for better candidate matching");
  } else {
    tips.push("Add required skills to attract qualified candidates");
  }

  // Benefits (10 pts)
  if (data.benefits.length >= 3) {
    score += 10;
  } else if (data.benefits.length > 0) {
    score += 5;
    tips.push("List 3+ benefits to stand out");
  } else {
    tips.push("Add benefits & perks to attract top talent");
  }

  // Experience range (5 pts)
  if (data.hasExperienceRange && data.minExperience !== null) score += 5;
  else tips.push("Specify experience range to filter applicants");

  // Education (5 pts)
  if (data.minDegree !== "any") score += 5;

  // Pipeline (5 pts)
  if (data.pipelineId) score += 5;
  else tips.push("Link a hiring pipeline for streamlined tracking");

  return { score, tips };
}
