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
  UpdateRoleDto,
} from '@app/contracts';
import { RpcClient } from '@app/messaging';
import { RequirePermission } from '../../common/access/access.guard';
import { roleIdPipe } from '../../common/id.pipe';

@ApiTags('roles')
@RequirePermission(Permissions.roleManage)
@Controller('roles')
export class RoleController {
  constructor(private readonly users: RpcClient) {}

  @Get()
  @ApiOkResponse({ type: [RoleResponse] })
  async list(): Promise<RoleResponse[]> {
    return this.users.send(RolePatterns.list, {});
  }

  @Post()
  @ApiCreatedResponse({ type: RoleResponse })
  async create(@Body() dto: CreateRoleDto): Promise<RoleResponse> {
    return this.users.send(RolePatterns.create, dto);
  }

  @Patch(':role_id')
  @ApiParam({ name: 'role_id', format: 'uuid' })
  @ApiOkResponse({ type: RoleResponse })
  async update(
    @Param('role_id', roleIdPipe) id: string,
    @Body() dto: UpdateRoleDto,
  ): Promise<RoleResponse> {
    return this.users.send(RolePatterns.update, { ...dto, id });
  }

  @Delete(':role_id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiParam({ name: 'role_id', format: 'uuid' })
  @ApiNoContentResponse()
  async delete(@Param('role_id', roleIdPipe) id: string): Promise<void> {
    await this.users.send<void>(RolePatterns.delete, id);
  }
}
