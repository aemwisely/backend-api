import { Injectable } from '@nestjs/common';
import {
  AppError,
  DEFAULT_ROLE_ID,
  Errors,
  RESERVED_PERMISSIONS,
  SYSTEM_ROLE_ID,
} from '@app/common';
import { uuidv7 } from 'uuidv7';
import { Role, RoleChanges, RoleRepository } from '../domain/role.repository';

@Injectable()
export class ManageRolesUseCase {
  constructor(private readonly roles: RoleRepository) {}

  async list(): Promise<Role[]> {
    return (await this.roles.list()).filter(({ id }) => id !== SYSTEM_ROLE_ID);
  }

  async create(input: { name: string; permissions: string[] }): Promise<Role> {
    this.assertGrantable(input.permissions);
    const role = {
      id: uuidv7(),
      name: input.name.trim(),
      is_active: true,
      permissions: input.permissions,
    };
    await this.roles.create(role);
    return role;
  }

  async update(id: string, changes: RoleChanges): Promise<Role> {
    this.assertVisible(id);
    this.assertGrantable(changes.permissions ?? []);
    const updated = await this.roles.update(id, {
      ...changes,
      ...(changes.name !== undefined && { name: changes.name.trim() }),
    });
    const role = updated && (await this.roles.findById(id));
    if (!role) throw this.roleNotFound(id);
    return role;
  }

  async delete(id: string): Promise<void> {
    this.assertVisible(id);
    if (id === DEFAULT_ROLE_ID) {
      throw new AppError(Errors.role.builtIn, `Role ${id} cannot be deleted`);
    }
    if (!(await this.roles.findById(id))) throw this.roleNotFound(id);
    if (!(await this.roles.delete(id))) {
      throw new AppError(Errors.role.inUse, `Users still have role ${id}`);
    }
  }

  async getUserRoles(userId: string): Promise<Role[]> {
    const roles = await this.roles.findUserRoles(userId);
    // A SYSTEM user looks missing.
    if (!roles || roles.some(({ id }) => id === SYSTEM_ROLE_ID)) {
      throw this.userNotFound(userId);
    }
    return roles;
  }

  async setUserRoles(userId: string, roleIds: string[]): Promise<Role[]> {
    roleIds.forEach((id) => this.assertVisible(id));
    await this.getUserRoles(userId);
    if (!(await this.roles.setUserRoles(userId, roleIds))) {
      throw this.userNotFound(userId);
    }
    return this.getUserRoles(userId);
  }

  /** SYSTEM answers like a role that does not exist. */
  private assertVisible(id: string): void {
    if (id === SYSTEM_ROLE_ID) throw this.roleNotFound(id);
  }

  private assertGrantable(permissions: string[]): void {
    const reserved = permissions.find((p) => RESERVED_PERMISSIONS.includes(p));
    if (reserved) {
      throw new AppError(
        Errors.role.invalidPermission,
        `${reserved} is for SYSTEM only`,
      );
    }
  }

  private roleNotFound(id: string): AppError {
    return new AppError(Errors.role.notFound, `Role ${id} not found`);
  }

  private userNotFound(id: string): AppError {
    return new AppError(Errors.user.notFound, `User ${id} not found`);
  }
}
