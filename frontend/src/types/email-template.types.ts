export type TemplateCategory =
  | "acknowledgment"
  | "screening"
  | "interview"
  | "rejection"
  | "offer"
  | "follow_up"
  | "onboarding"
  | "custom";

export const TEMPLATE_CATEGORY_LABELS: Record<TemplateCategory, string> = {
  acknowledgment: "Application Received",
  screening: "Screening",
  interview: "Interview",
  rejection: "Rejection",
  offer: "Offer Letter",
  follow_up: "Follow-Up",
  onboarding: "Onboarding",
  custom: "Custom",
};

export const TEMPLATE_CATEGORY_COLORS: Record<
  TemplateCategory,
  { bg: string; text: string; border: string }
> = {
  acknowledgment: {
    bg: "bg-blue-50",
    text: "text-blue-700",
    border: "border-blue-200",
  },
  screening: {
    bg: "bg-cyan-50",
    text: "text-cyan-700",
    border: "border-cyan-200",
  },
  interview: {
    bg: "bg-purple-50",
    text: "text-purple-700",
    border: "border-purple-200",
  },
  rejection: {
    bg: "bg-red-50",
    text: "text-red-600",
    border: "border-red-200",
  },
  offer: {
    bg: "bg-green-50",
    text: "text-green-700",
    border: "border-green-200",
  },
  follow_up: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
  },
  onboarding: {
    bg: "bg-teal-50",
    text: "text-teal-700",
    border: "border-teal-200",
  },
  custom: {
    bg: "bg-gray-50",
    text: "text-gray-600",
    border: "border-gray-200",
  },
};

export interface EmailTemplate {
  _id: string;
  name: string;
  subject: string;
  body: string;
  category: TemplateCategory;
  status: "active" | "draft";
  isDefault: boolean;
  isTemplate: boolean;
  sourceTemplate?: string | null;
  variables: string[];
  createdAt: string;
  updatedAt: string;
}

export type CreateEmailTemplateDto = Omit<
  EmailTemplate,
  "_id" | "createdAt" | "updatedAt"
>;

export const TEMPLATE_VARIABLES = [
  { key: "{{candidate_name}}", label: "Candidate Name", example: "John Smith" },
  {
    key: "{{job_title}}",
    label: "Job Title",
    example: "Senior Frontend Developer",
  },
  { key: "{{company_name}}", label: "Company Name", example: "HRPRO Inc." },
  {
    key: "{{interview_date}}",
    label: "Interview Date",
    example: "March 5, 2026",
  },
  {
    key: "{{interview_time}}",
    label: "Interview Time",
    example: "2:00 PM IST",
  },
  {
    key: "{{interview_link}}",
    label: "Interview Link",
    example: "https://meet.google.com/abc-xyz",
  },
  {
    key: "{{interviewer_name}}",
    label: "Interviewer Name",
    example: "Sarah Chen",
  },
  {
    key: "{{recruiter_name}}",
    label: "Recruiter Name",
    example: "Alex Rivera",
  },
  { key: "{{deadline}}", label: "Deadline", example: "March 10, 2026" },
  { key: "{{offer_salary}}", label: "Offer Salary", example: "$120,000" },
  {
    key: "{{portal_link}}",
    label: "Portal Link",
    example: "https://careers.company.com",
  },
];
