import { Injectable } from '@nestjs/common';
import { AppError, Errors, SYSTEM_ROLE } from '@app/common';
import type { UserAccess } from '@app/contracts';
import { RoleRepository } from '../domain/role.repository';

@Injectable()
export class GetAccessUseCase {
  constructor(private readonly roles: RoleRepository) {}

  async execute(userId: string): Promise<UserAccess> {
    const access = await this.roles.findAccess(userId);
    if (!access) {
      throw new AppError(
        Errors.auth.invalidToken,
        `User ${userId} is missing or inactive`,
      );
    }
    return {
      is_system: access.roles.includes(SYSTEM_ROLE),
      permissions: access.permissions,
    };
  }
}
