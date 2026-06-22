// =============================================================================
// Data Types
// =============================================================================

export type UserRole = "ADMIN" | "HR_MANAGER" | "RECRUITER" | "MEMBER";
export type UserStatus =
  | "ACTIVE"
  | "INACTIVE"
  | "PENDING_VERIFICATION"
  | "SUSPENDED"
  | "INVITED";
export type InvitationStatus = "pending" | "accepted" | "expired" | "cancelled";

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: "Admin",
  HR_MANAGER: "HR Manager",
  RECRUITER: "Recruiter",
  MEMBER: "Member",
};

export interface LoginActivity {
  ipAddress: string;
  userAgent: string;
  createdAt: string;
  isActive: boolean;
  lastActivity?: string;
}

export interface User {
  _id: string;
  name: string;
  slug: string;
  email: string;
  password: string;
  isEmailVerified: boolean;
  status:
    | "INVITED"
    | "PENDING_VERIFICATION"
    | "ACTIVE"
    | "SUSPENDED"
    | "INACTIVE";
  createdAt: Date;
  updatedAt: Date;
  phone?: string;
  avatar?: string;
  organization?: string;
  role?: "ADMIN" | "HR_MANAGER" | "RECRUITER" | "MEMBER";
  lastLoginAt?: Date;
}

export interface UserWithSession extends User {
  sessions?: LoginActivity[];
}

export interface Invitation {
  email: string;
  name: string;
  role: UserRole;
  invitedBy: string;
  invitedAt: string;
  status: InvitationStatus;
  expiresAt: string;
  customMessage: string | null;
  password: boolean; // whether a password was set at invite time
}

export interface Role {
  name: string;
  description: string;
  userCount: number;
  isDefault: boolean;
}
