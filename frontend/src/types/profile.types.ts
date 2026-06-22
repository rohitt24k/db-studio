export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: string;
  phone?: string;
  timezone: string;
  joinedDate: string;
}

export interface SessionLog {
  id: string;
  device: string;
  browser: string;
  os: string;
  ip: string;
  location: string;
  loginTime: string;
  lastActive: string;
  status: "active" | "expired";
  isCurrent: boolean;
}

export interface SubscriptionInfo {
  plan: string;
  status: "active" | "trial" | "expired" | "cancelled";
  billingCycle: "monthly" | "yearly";
  nextBillingDate: string;
  price: number;
  currency: string;
  features: string[];
  maxUsers: number;
  usedUsers: number;
}

export interface NotificationPreference {
  key: string;
  label: string;
  description: string;
  email: boolean;
  push: boolean;
  sms: boolean;
}
