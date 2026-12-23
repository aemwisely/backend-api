export interface Role {
  name: string;
  permissions: string[];
}

// Port. An abstract class (not an interface) so it also works as the DI token.
export abstract class RoleRepository {
  /** Null when the user is missing, deleted or inactive. */
  abstract findAccess(
    userId: string,
  ): Promise<{ roles: string[]; permissions: string[] } | null>;
  /** Every permission that a role can be given. */
  abstract listPermissions(): Promise<string[]>;
  abstract list(): Promise<Role[]>;
  /** @throws AppError (role.nameTaken, role.invalidPermission) */
  abstract create(role: Role): Promise<void>;
  /**
   * Replaces the whole set. Returns false when the role does not exist.
   * @throws AppError (role.invalidPermission)
   */
  abstract setPermissions(role: Role): Promise<boolean>;
  abstract exists(name: string): Promise<boolean>;
  /** Returns false when the role is missing or a user still has it. */
  abstract delete(name: string): Promise<boolean>;
  /** Null when the user does not exist. */
  abstract findUserRoles(userId: string): Promise<string[] | null>;
  /**
   * Replaces the whole set. Returns false when the user does not exist.
   * @throws AppError (role.notFound)
   */
  abstract setUserRoles(userId: string, roles: string[]): Promise<boolean>;
}
