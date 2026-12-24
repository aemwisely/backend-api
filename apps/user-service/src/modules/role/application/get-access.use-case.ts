import { Injectable } from '@nestjs/common';
import { APP_MODULES, AppError, Errors, SYSTEM_ROLE_ID } from '@app/common';
import type { AccessQuery, MenuResponse, UserAccess } from '@app/contracts';
import { ModuleRepository } from '../domain/module.repository';
import { RoleRepository } from '../domain/role.repository';

@Injectable()
export class GetAccessUseCase {
  constructor(
    private readonly roles: RoleRepository,
    private readonly modules: ModuleRepository,
  ) {}

  async execute({ user_id, session_id }: AccessQuery): Promise<UserAccess> {
    const [access, modules] = await Promise.all([
      this.roles.findAccess(user_id, session_id),
      this.modules.listEnabled(),
    ]);
    if (!access) {
      throw new AppError(
        Errors.auth.invalidToken,
        `User ${user_id} is missing or inactive, or session ${session_id} has ended`,
      );
    }
    return {
      is_system: access.role_ids.includes(SYSTEM_ROLE_ID),
      permissions: access.permissions,
      modules,
    };
  }

  /** One menu per enabled module on which the user has at least one permission. */
  async menus(query: AccessQuery): Promise<MenuResponse[]> {
    const access = await this.execute(query);
    return APP_MODULES.filter(({ code }) => access.modules.includes(code))
      .map(({ code, name, permissions }) => ({
        code,
        name,
        permissions: permissions.filter(
          (p) => access.is_system || access.permissions.includes(p),
        ),
      }))
      .filter((menu) => menu.permissions.length > 0);
  }
}
