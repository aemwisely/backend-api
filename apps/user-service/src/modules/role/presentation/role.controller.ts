import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  CreateRoleDto,
  RolePatterns,
  RoleResponse,
  SetUserRolesMessage,
  UserRolesResponse,
} from '@app/contracts';
import type { UserAccess } from '@app/contracts';
import { GetAccessUseCase } from '../application/get-access.use-case';
import { ManageRolesUseCase } from '../application/manage-roles.use-case';

@Controller()
export class RoleController {
  constructor(
    private readonly access: GetAccessUseCase,
    private readonly roles: ManageRolesUseCase,
  ) {}

  @MessagePattern(RolePatterns.getAccess)
  async getAccess(@Payload() userId: string): Promise<UserAccess> {
    return this.access.execute(userId);
  }

  @MessagePattern(RolePatterns.listPermissions)
  async listPermissions(): Promise<string[]> {
    return this.roles.listPermissions();
  }

  @MessagePattern(RolePatterns.list)
  async list(): Promise<RoleResponse[]> {
    return this.roles.list();
  }

  @MessagePattern(RolePatterns.create)
  async create(@Payload() dto: CreateRoleDto): Promise<RoleResponse> {
    return this.roles.create(dto);
  }

  @MessagePattern(RolePatterns.setPermissions)
  async setPermissions(@Payload() dto: CreateRoleDto): Promise<RoleResponse> {
    return this.roles.setPermissions(dto);
  }

  @MessagePattern(RolePatterns.delete)
  async delete(@Payload() name: string): Promise<void> {
    await this.roles.delete(name);
  }

  @MessagePattern(RolePatterns.getUserRoles)
  async getUserRoles(@Payload() userId: string): Promise<UserRolesResponse> {
    return { roles: await this.roles.getUserRoles(userId) };
  }

  @MessagePattern(RolePatterns.setUserRoles)
  async setUserRoles(
    @Payload() { user_id, roles }: SetUserRolesMessage,
  ): Promise<UserRolesResponse> {
    return { roles: await this.roles.setUserRoles(user_id, roles) };
  }
}
