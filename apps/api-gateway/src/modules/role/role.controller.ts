import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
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
  RolePatterns,
  RoleResponse,
  SetRolePermissionsDto,
  SetUserRolesDto,
  UserRolesResponse,
} from '@app/contracts';
import { RpcClient } from '@app/messaging';
import { RequirePermission } from '../../common/access/access.guard';
import { userIdPipe } from '../../common/user-id.pipe';

@ApiTags('roles')
@RequirePermission(Permissions.roleManage)
@Controller()
export class RoleController {
  constructor(private readonly users: RpcClient) {}

  @Get('permissions')
  @ApiOkResponse({ type: [String] })
  async listPermissions(): Promise<string[]> {
    return this.users.send(RolePatterns.listPermissions, {});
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

  @Put('roles/:name/permissions')
  @ApiOkResponse({ type: RoleResponse })
  async setPermissions(
    @Param('name') name: string,
    @Body() dto: SetRolePermissionsDto,
  ): Promise<RoleResponse> {
    return this.users.send(RolePatterns.setPermissions, { ...dto, name });
  }

  @Delete('roles/:name')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  async delete(@Param('name') name: string): Promise<void> {
    await this.users.send<void>(RolePatterns.delete, name);
  }

  @Get('users/:id/roles')
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: UserRolesResponse })
  async getUserRoles(
    @Param('id', userIdPipe) id: string,
  ): Promise<UserRolesResponse> {
    return this.users.send(RolePatterns.getUserRoles, id);
  }

  @Put('users/:id/roles')
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: UserRolesResponse })
  async setUserRoles(
    @Param('id', userIdPipe) id: string,
    @Body() dto: SetUserRolesDto,
  ): Promise<UserRolesResponse> {
    return this.users.send(RolePatterns.setUserRoles, { ...dto, user_id: id });
  }
}
