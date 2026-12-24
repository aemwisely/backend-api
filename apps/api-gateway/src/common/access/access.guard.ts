import {
  CanActivate,
  ExecutionContext,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC } from '@app/auth';
import { Permission } from '@app/common';
import { ModulePatterns, RolePatterns, UserAccess } from '@app/contracts';
import { RpcClient } from '@app/messaging';
import { Access, AuthorizedRequest } from './access';

const PERMISSION = 'access:permission';
const MODULE = 'access:module';

/** Answers 403 unless the caller has the permission. SYSTEM always has it. */
export const RequirePermission = (permission: Permission) =>
  SetMetadata(PERMISSION, permission);

/**
 * Puts a controller in a module of APP_MODULES: 404 while the module is switched off.
 * Works on @Public() endpoints too.
 */
export const InModule = (code: string) => SetMetadata(MODULE, code);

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
    const module = this.reflector.getAllAndOverride<string | undefined>(
      MODULE,
      targets,
    );
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) {
      if (module) {
        Access.assertEnabled(
          await this.users.send<string[]>(ModulePatterns.listEnabled, {}),
          module,
        );
      }
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthorizedRequest>();
    const { sub: userId, sid } = request.user;
    request.access = new Access(
      userId,
      await this.users.send<UserAccess>(RolePatterns.getAccess, {
        user_id: userId,
        session_id: sid,
      }),
    );

    if (module) request.access.assertModule(module);

    const permission = this.reflector.getAllAndOverride<Permission | undefined>(
      PERMISSION,
      targets,
    );
    if (permission) request.access.assertCan(permission);
    return true;
  }
}
