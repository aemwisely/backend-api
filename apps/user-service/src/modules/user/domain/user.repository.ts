import type { CommonFilter } from '@app/contracts';
import { User, UserChanges } from './user';

// Port. An abstract class (not an interface) so it also works as the DI token.
export abstract class UserRepository {
  /**
   * Also gives the user the default role.
   * @throws AppError (user.emailTaken) when the email is already taken
   */
  abstract create(user: User, passwordHash: string): Promise<void>;
  /** Newest first, with the total count. Returns every user when filter.pagination is false. */
  abstract queryUserPagination(
    filter: CommonFilter,
    includeSystem: boolean,
  ): Promise<[User[], number]>;
  /** Finds by normalized email. The only method that returns the password hash. */
  abstract findCredentialsByEmail(
    email: string,
  ): Promise<{ user: User; passwordHash: string } | null>;
  /** Without includeSystem, a SYSTEM user is reported as missing. */
  abstract findById(id: string, includeSystem: boolean): Promise<User | null>;
  /**
   * Writes only the given fields. Returns null when the user does not exist.
   * @throws AppError (user.emailTaken) when the email is already taken
   */
  abstract update(id: string, changes: UserChanges): Promise<User | null>;
  /** Soft delete. Returns false when the user does not exist. */
  abstract delete(id: string): Promise<boolean>;
}
