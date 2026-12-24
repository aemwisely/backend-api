// Framework-free: safe to import from any domain layer.

// Two roles have a meaning in code, so their ids are fixed. Every other role is plain data.
/**
 * Passes every permission check. The API never shows this role or its users, not even to
 * another SYSTEM user, and cannot grant or remove it: that takes direct database access.
 */
export const SYSTEM_ROLE_ID = '00000000-0000-7000-8000-000000000001';
/** Given to every new user. */
export const DEFAULT_ROLE_ID = '00000000-0000-7000-8000-000000000003';

// Permissions that the code checks, named <menu>:<action>. Each has a row in the permissions table.
export const Permissions = {
  userRead: 'user:read',
  userUpdate: 'user:update',
  userDelete: 'user:delete',
  roleManage: 'role:manage',
} as const;

export type Permission = (typeof Permissions)[keyof typeof Permissions];

/** SYSTEM only: whoever manages roles can give themselves any permission. */
export const RESERVED_PERMISSIONS: readonly string[] = [Permissions.roleManage];

export interface ModuleDefinition {
  /** Also the prefix of its permissions. */
  code: string;
  /** Menu label. */
  name: string;
  /** Always on: the system cannot be managed without it. */
  isCore: boolean;
  permissions: readonly Permission[];
}

// The module registry, in menu order. user-service copies it to the database when it starts.
// A new module that is not core starts switched off, so its code can be deployed unseen.
export const APP_MODULES: readonly ModuleDefinition[] = [
  {
    code: 'user',
    name: 'Users',
    isCore: true,
    permissions: [
      Permissions.userRead,
      Permissions.userUpdate,
      Permissions.userDelete,
    ],
  },
  {
    code: 'role',
    name: 'Roles',
    isCore: true,
    permissions: [Permissions.roleManage],
  },
];
