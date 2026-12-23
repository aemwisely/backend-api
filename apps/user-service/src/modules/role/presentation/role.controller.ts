import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  CreateRoleDto,
  MenuResponse,
  ModulePatterns,
  ModuleResponse,
  RolePatterns,
  RoleResponse,
  SetModuleEnabledMessage,
  SetUserRolesMessage,
  UpdateRoleMessage,
} from '@app/contracts';
import type { UserAccess } from '@app/contracts';
import { GetAccessUseCase } from '../application/get-access.use-case';
import { ManageModulesUseCase } from '../application/manage-modules.use-case';
import { ManageRolesUseCase } from '../application/manage-roles.use-case';

@Controller()
export class RoleController {
  constructor(
    private readonly access: GetAccessUseCase,
    private readonly roles: ManageRolesUseCase,
    private readonly modules: ManageModulesUseCase,
  ) {}

  @MessagePattern(RolePatterns.getAccess)
  async getAccess(@Payload() userId: string): Promise<UserAccess> {
    return this.access.execute(userId);
  }

  @MessagePattern(RolePatterns.getUserMenus)
  async getUserMenus(@Payload() userId: string): Promise<MenuResponse[]> {
    return this.access.menus(userId);
  }

  @MessagePattern(ModulePatterns.listEnabled)
  async listEnabledModules(): Promise<string[]> {
    return this.modules.listEnabled();
  }

  @MessagePattern(ModulePatterns.list)
  async listModules(): Promise<ModuleResponse[]> {
    return this.modules.list();
  }

  @MessagePattern(ModulePatterns.setEnabled)
  async setModuleEnabled(
    @Payload() { code, is_enabled }: SetModuleEnabledMessage,
  ): Promise<ModuleResponse> {
    return this.modules.setEnabled(code, is_enabled);
  }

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
