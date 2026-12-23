import { Injectable } from '@nestjs/common';
import { AppError, BUILT_IN_ROLES, Errors, SYSTEM_ROLE } from '@app/common';
import { Role, RoleRepository } from '../domain/role.repository';

@Injectable()
export class ManageRolesUseCase {
  constructor(private readonly roles: RoleRepository) {}

  async listPermissions(): Promise<string[]> {
    return this.roles.listPermissions();
  }

  async list(): Promise<Role[]> {
    return this.roles.list();
  }

  async create(role: Role): Promise<Role> {
    await this.roles.create(role);
    return role;
  }

  async setPermissions(role: Role): Promise<Role> {
    // SYSTEM passes every check already, so a permission list would only mislead.
    if (role.name === SYSTEM_ROLE) {
      throw new AppError(Errors.role.builtIn, 'SYSTEM cannot be changed');
    }
    if (!(await this.roles.setPermissions(role))) {
      throw this.roleNotFound(role.name);
    }
    return role;
  }

  async delete(name: string): Promise<void> {
    if (BUILT_IN_ROLES.includes(name)) {
      throw new AppError(Errors.role.builtIn, `${name} cannot be deleted`);
    }
    if (!(await this.roles.exists(name))) throw this.roleNotFound(name);
    if (!(await this.roles.delete(name))) {
      throw new AppError(Errors.role.inUse, `Users still have role ${name}`);
    }
  }

  async getUserRoles(userId: string): Promise<string[]> {
    const roles = await this.roles.findUserRoles(userId);
    if (!roles) throw this.userNotFound(userId);
    return roles;
  }

  async setUserRoles(userId: string, roles: string[]): Promise<string[]> {
    if (!(await this.roles.setUserRoles(userId, roles))) {
      throw this.userNotFound(userId);
    }
    return roles;
  }

  private roleNotFound(name: string): AppError {
    return new AppError(Errors.role.notFound, `Role ${name} not found`);
  }

  private userNotFound(id: string): AppError {
    return new AppError(Errors.user.notFound, `User ${id} not found`);
  }
}
