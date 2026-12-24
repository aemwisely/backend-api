import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  CreateRoleDto,
  RolePatterns,
  RoleResponse,
  SetUserRolesMessage,
  UpdateRoleMessage,
} from '@app/contracts';
import { ManageRolesUseCase } from '../application/manage-roles.use-case';

@Controller()
export class RoleController {
  constructor(private readonly roles: ManageRolesUseCase) {}

  @MessagePattern(RolePatterns.list)
  async list(): Promise<RoleResponse[]> {
    return this.roles.list();
  }

  @MessagePattern(RolePatterns.create)
  async create(@Payload() dto: CreateRoleDto): Promise<RoleResponse> {
    return this.roles.create(dto);
  }

  @MessagePattern(RolePatterns.update)
  async update(@Payload() message: UpdateRoleMessage): Promise<RoleResponse> {
    const { id, ...changes } = message;
    return this.roles.update(id, changes);
  }

  @MessagePattern(RolePatterns.delete)
  async delete(@Payload() id: string): Promise<void> {
    await this.roles.delete(id);
  }

  @MessagePattern(RolePatterns.getUserRoles)
  async getUserRoles(@Payload() userId: string): Promise<RoleResponse[]> {
    return this.roles.getUserRoles(userId);
  }

  @MessagePattern(RolePatterns.setUserRoles)
  async setUserRoles(
    @Payload() { user_id, role_ids }: SetUserRolesMessage,
  ): Promise<RoleResponse[]> {
    return this.roles.setUserRoles(user_id, role_ids);
  }
}
