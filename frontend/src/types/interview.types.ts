// ─── Legacy Calendar-page interview types ─────────────────────────────────────
// These are used by InterviewCalendar.tsx and its mock data / modal.
// They are LOCAL-only (not synced with the backend Cal.com flow).

export type InterviewType =
  | "phone_screen"
  | "technical"
  | "behavioral"
  | "hiring_manager"
  | "culture_fit"
  | "final";

export const INTERVIEW_TYPE_LABELS: Record<InterviewType, string> = {
  phone_screen: "Phone Screen",
  technical: "Technical",
  behavioral: "Behavioral",
  hiring_manager: "Hiring Manager",
  culture_fit: "Culture Fit",
  final: "Final Round",
};

export const INTERVIEW_TYPE_COLORS: Record<InterviewType, string> = {
  phone_screen: "#6366f1",
  technical: "#0891b2",
  behavioral: "#7c3aed",
  hiring_manager: "#059669",
  culture_fit: "#d97706",
  final: "#dc2626",
};

export interface Interview {
  id: string;
  candidateName: string;
  candidateEmail: string;
  jobTitle: string;
  type: InterviewType;
  status: "scheduled" | "completed" | "cancelled";
  date: string; // "YYYY-MM-DD"
  startTime: string; // "HH:mm"
  endTime: string; // "HH:mm"
  interviewerName: string;
  meetingLink?: string;
  notes?: string;
}

// ─── Cal.com status ───────────────────────────────────────────────────────────


export interface CalStatus {
  isCalConnected: boolean;
  isCalGoogleConnected: boolean;
  calUsername: string | null;
}

export interface CalSlot {
  time: string; // ISO datetime
}

export type CalSlotsMap = Record<string, CalSlot[]>;

// ─── Interview Schedule (mirrors backend InterviewScheduleDto) ─────────────────

export type InterviewScheduleStatus =
  | "SCHEDULED"
  | "RESCHEDULED"
  | "CANCELLED"
  | "COMPLETED"
  | "NO_SHOW";

export interface InterviewScheduleRecruiter {
  _id: string;
  name: string;
  email: string;
  avatar?: string;
  calUsername?: string;
}

export interface InterviewSchedule {
  _id: string;
  organization: string;
  jobPost: string | { _id: string; title: string };
  applicationTracking: string;
  pipelineStageId: string;
  recruiter: string | InterviewScheduleRecruiter;
  candidateEmail: string;
  candidateName: string;
  candidateTimezone: string;
  calBookingUid?: string;
  calEventTypeId?: number;
  scheduledAt: string; // ISO
  scheduledEndAt?: string; // ISO
  meetingUrl?: string;
  location?: string;
  status: InterviewScheduleStatus;
  rescheduledFrom?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  confirmationEmailSentAt?: string;
  scheduledBy?: string;
  calRawPayload?: Record<string, unknown>;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

// ─── Request payloads ─────────────────────────────────────────────────────────

export interface ScheduleInterviewPayload {
  applicationTrackingId: string;
  pipelineStageId: string;
  recruiterId: string;
  selectedSlot: string; // ISO UTC
  candidateEmail: string;
  candidateName: string;
  candidateTimezone?: string;
}

export interface RescheduleInterviewPayload {
  newSlot: string;
  reason?: string;
}
