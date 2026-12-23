import {
  CanActivate,
  ExecutionContext,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC } from '@app/auth';
import { Permission } from '@app/common';
import { RolePatterns, UserAccess } from '@app/contracts';
import { RpcClient } from '@app/messaging';
import { Access, AuthorizedRequest } from './access';

const PERMISSION = 'access:permission';

/** Answers 403 unless the caller has the permission. SYSTEM always has it. */
export const RequirePermission = (permission: Permission) =>
  SetMetadata(PERMISSION, permission);

// Reads the access on every request instead of from the token, so that a deleted or
// deactivated user, or a removed role, takes effect at once.
@Injectable()
export class AccessGuard implements CanActivate {
  constructor(
    private readonly users: RpcClient,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthorizedRequest>();
    const userId = request.user.sub;
    request.access = new Access(
      userId,
      await this.users.send<UserAccess>(RolePatterns.getAccess, userId),
    );

    const permission = this.reflector.getAllAndOverride<Permission | undefined>(
      PERMISSION,
      targets,
    );
    if (permission) request.access.assertCan(permission);
    return true;
  }
}
