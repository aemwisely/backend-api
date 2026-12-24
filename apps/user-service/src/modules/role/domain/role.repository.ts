export interface Role {
  id: string;
  name: string;
  is_active: boolean;
  permissions: string[];
}

export type RoleChanges = Partial<Omit<Role, 'id'>>;

// Port. An abstract class (not an interface) so it also works as the DI token.
export abstract class RoleRepository {
  /**
   * Permissions come from active roles only.
   * Null when the user is missing, deleted or inactive, or the session has ended.
   */
  abstract findAccess(
    userId: string,
    sessionId: string,
  ): Promise<{ role_ids: string[]; permissions: string[] } | null>;
  abstract list(): Promise<Role[]>;
  abstract findById(id: string): Promise<Role | null>;
  /** @throws AppError (role.nameTaken, role.invalidPermission) */
  abstract create(role: Role): Promise<void>;
  /**
   * Writes only the given fields; permissions replace the whole set.
   * Returns false when the role does not exist.
   * @throws AppError (role.nameTaken, role.invalidPermission)
   */
  abstract update(id: string, changes: RoleChanges): Promise<boolean>;
  /** Returns false when the role is missing or a user still has it. */
  abstract delete(id: string): Promise<boolean>;
  /** Null when the user does not exist. */
  abstract findUserRoles(userId: string): Promise<Role[] | null>;
  /**
   * Replaces the whole set. Returns false when the user does not exist.
   * @throws AppError (role.notFound)
   */
  abstract setUserRoles(userId: string, roleIds: string[]): Promise<boolean>;
}
