// =============================================================================
// Data Types
// =============================================================================

export type PermissionScope = "all" | "own" | null;

export interface PermissionActions {
  read: PermissionScope;
  create: boolean;
  update: PermissionScope;
  delete: boolean | PermissionScope;
  import: boolean;
  share: boolean;
  export: boolean;
}

export interface Role {
  id: string;
  name: string;
  description: string;
  type: "default" | "custom";
  isDefault: boolean;
  userCount: number;
  permissionCount: number;
  createdAt: string;
  createdBy: string;
  lastModified: string;
}

export interface Feature {
  id: string;
  name: string;
  description: string;
  category: string;
}

export interface Permission {
  roleId: string;
  featureId: string;
  actions: PermissionActions;
}

export interface UserRoleAssignment {
  userId: string;
  userName: string;
  roleIds: string[];
  assignedAt: string;
  assignedBy: string;
}

export interface PermissionOverride {
  featureId: string;
  featureName: string;
  action: keyof PermissionActions;
  type: "added" | "removed";
  scope: PermissionScope;
  addedAt?: string;
  addedBy?: string;
  removedAt?: string;
  removedBy?: string;
  reason: string;
}

export interface UserPermissionOverride {
  userId: string;
  userName: string;
  overrides: PermissionOverride[];
}

export interface PermissionAuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  action:
    | "create_role"
    | "update_role"
    | "delete_role"
    | "add_user_permission"
    | "remove_user_permission"
    | "assign_role"
    | "unassign_role";
  targetType: "role" | "user" | "permission";
  targetId: string;
  targetName: string;
  changes: {
    type: string;
    [key: string]: any;
  };
}

// =============================================================================
// Component Props
// =============================================================================

export interface RolePermissionSystemProps {
  /** The list of roles to display */
  roles: Role[];
  /** Available features for permission assignment */
  features: Feature[];
  /** Permission matrix mapping roles to features and actions */
  permissions: Permission[];
  /** User-role assignments showing which users have which roles */
  userRoleAssignments: UserRoleAssignment[];
  /** User-specific permission overrides */
  userPermissionOverrides: UserPermissionOverride[];
  /** Audit log of permission changes */
  permissionAuditLogs: PermissionAuditLog[];
  /** Called when user wants to view role details */
}
