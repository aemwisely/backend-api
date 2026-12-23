import { AppError, Errors, Permission } from '@app/common';
import type { AuthenticatedRequest } from '@app/auth';
import type { UserAccess } from '@app/contracts';

export interface AuthorizedRequest extends AuthenticatedRequest {
  access: Access;
}

/** What the caller of the current request may do. */
export class Access {
  readonly isSystem: boolean;

  constructor(
    private readonly userId: string,
    private readonly granted: UserAccess,
  ) {
    this.isSystem = granted.is_system;
  }

  isSelf(userId: string): boolean {
    // A UUID in a URL may be upper case.
    return userId.toLowerCase() === this.userId;
  }

  /** A module that is switched off answers like a route that does not exist, also to SYSTEM. */
  assertModule(code: string): void {
    Access.assertEnabled(this.granted.modules, code);
  }

  static assertEnabled(enabled: string[], code: string): void {
    if (!enabled.includes(code)) {
      throw new AppError(Errors.system.notFound, `Module ${code} is off`);
    }
  }

  assertCan(permission: Permission): void {
    this.assertModule(permission.split(':')[0]);
    if (!this.isSystem && !this.granted.permissions.includes(permission)) {
      throw new AppError(
        Errors.auth.forbidden,
        `User ${this.userId} lacks ${permission}`,
      );
    }
  }
}
