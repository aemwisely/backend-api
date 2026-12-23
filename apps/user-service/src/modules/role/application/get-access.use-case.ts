import { Injectable } from '@nestjs/common';
import { APP_MODULES, AppError, Errors, SYSTEM_ROLE_ID } from '@app/common';
import type { MenuResponse, UserAccess } from '@app/contracts';
import { ModuleRepository } from '../domain/module.repository';
import { RoleRepository } from '../domain/role.repository';

@Injectable()
export class GetAccessUseCase {
  constructor(
    private readonly roles: RoleRepository,
    private readonly modules: ModuleRepository,
  ) {}

  async execute(userId: string): Promise<UserAccess> {
    const [access, modules] = await Promise.all([
      this.roles.findAccess(userId),
      this.modules.listEnabled(),
    ]);
    if (!access) {
      throw new AppError(
        Errors.auth.invalidToken,
        `User ${userId} is missing or inactive`,
      );
    }
    return {
      is_system: access.role_ids.includes(SYSTEM_ROLE_ID),
      permissions: access.permissions,
      modules,
    };
  }

  /** One menu per enabled module on which the user has at least one permission. */
  async menus(userId: string): Promise<MenuResponse[]> {
    const access = await this.execute(userId);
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
