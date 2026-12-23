// Framework-free: safe to import from any domain layer.

/** Passes every permission check. Its users are hidden from everyone else. */
export const SYSTEM_ROLE = 'SYSTEM';
/** Given to every new user. */
export const DEFAULT_ROLE = 'USER';
export const BUILT_IN_ROLES: readonly string[] = [
  SYSTEM_ROLE,
  'ADMIN',
  DEFAULT_ROLE,
];

// Permissions that the code checks. Grantable ones also need a row in the permissions table.
export const Permissions = {
  userRead: 'user:read',
  userUpdate: 'user:update',
  userDelete: 'user:delete',
  // Deliberately not in the table: whoever manages roles can give themselves any permission.
  roleManage: 'role:manage',
} as const;

export type Permission = (typeof Permissions)[keyof typeof Permissions];
