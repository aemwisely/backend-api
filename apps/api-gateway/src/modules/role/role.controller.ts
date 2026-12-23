import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { Permissions } from '@app/common';
import {
  CreateRoleDto,
  ModulePatterns,
  ModuleResponse,
  RolePatterns,
  RoleResponse,
  SetModuleEnabledDto,
  SetUserRolesDto,
  UpdateRoleDto,
} from '@app/contracts';
import { RpcClient } from '@app/messaging';
import { RequirePermission } from '../../common/access/access.guard';
import { roleIdPipe, userIdPipe } from '../../common/id.pipe';

@ApiTags('roles')
@RequirePermission(Permissions.roleManage)
@Controller()
export class RoleController {
  constructor(private readonly users: RpcClient) {}

  /** Every module, also those switched off, with the permissions that a role can be given. */
  @Get('modules')
  @ApiOkResponse({ type: [ModuleResponse] })
  async listModules(): Promise<ModuleResponse[]> {
    return this.users.send(ModulePatterns.list, {});
  }

  @Patch('modules/:code')
  @ApiOkResponse({ type: ModuleResponse })
  async setModuleEnabled(
    @Param('code') code: string,
    @Body() dto: SetModuleEnabledDto,
  ): Promise<ModuleResponse> {
    return this.users.send(ModulePatterns.setEnabled, { ...dto, code });
  }

  @Get('roles')
  @ApiOkResponse({ type: [RoleResponse] })
  async list(): Promise<RoleResponse[]> {
    return this.users.send(RolePatterns.list, {});
  }

  @Post('roles')
  @ApiCreatedResponse({ type: RoleResponse })
  async create(@Body() dto: CreateRoleDto): Promise<RoleResponse> {
    return this.users.send(RolePatterns.create, dto);
  }

  @Patch('roles/:role_id')
  @ApiParam({ name: 'role_id', format: 'uuid' })
  @ApiOkResponse({ type: RoleResponse })
  async update(
    @Param('role_id', roleIdPipe) id: string,
    @Body() dto: UpdateRoleDto,
  ): Promise<RoleResponse> {
    return this.users.send(RolePatterns.update, { ...dto, id });
  }

  @Delete('roles/:role_id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiParam({ name: 'role_id', format: 'uuid' })
  @ApiNoContentResponse()
  async delete(@Param('role_id', roleIdPipe) id: string): Promise<void> {
    await this.users.send<void>(RolePatterns.delete, id);
  }

  @Get('users/:id/roles')
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: [RoleResponse] })
  async getUserRoles(
    @Param('id', userIdPipe) id: string,
  ): Promise<RoleResponse[]> {
    return this.users.send(RolePatterns.getUserRoles, id);
  }

  @Put('users/:id/roles')
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: [RoleResponse] })
  async setUserRoles(
    @Param('id', userIdPipe) id: string,
    @Body() dto: SetUserRolesDto,
  ): Promise<RoleResponse[]> {
    return this.users.send(RolePatterns.setUserRoles, { ...dto, user_id: id });
  }
}
