import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { ApiOkResponse, ApiParam, ApiTags } from '@nestjs/swagger';
import { Permissions } from '@app/common';
import { RolePatterns, RoleResponse, SetUserRolesDto } from '@app/contracts';
import { RpcClient } from '@app/messaging';
import { RequirePermission } from '../../common/access/access.guard';
import { userIdPipe } from '../../common/id.pipe';

@ApiTags('user roles')
@RequirePermission(Permissions.roleManage)
@Controller('users/:id/roles')
export class UserRoleController {
  constructor(private readonly users: RpcClient) {}

  @Get()
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: [RoleResponse] })
  async getUserRoles(
    @Param('id', userIdPipe) id: string,
  ): Promise<RoleResponse[]> {
    return this.users.send(RolePatterns.getUserRoles, id);
  }

  @Put()
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: [RoleResponse] })
  async setUserRoles(
    @Param('id', userIdPipe) id: string,
    @Body() dto: SetUserRolesDto,
  ): Promise<RoleResponse[]> {
    return this.users.send(RolePatterns.setUserRoles, { ...dto, user_id: id });
  }
}
