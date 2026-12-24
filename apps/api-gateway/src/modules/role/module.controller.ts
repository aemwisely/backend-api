import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Permissions } from '@app/common';
import {
  ModulePatterns,
  ModuleResponse,
  SetModuleEnabledDto,
} from '@app/contracts';
import { RpcClient } from '@app/messaging';
import { RequirePermission } from '../../common/access/access.guard';

@ApiTags('modules')
@RequirePermission(Permissions.roleManage)
@Controller('modules')
export class ModuleController {
  constructor(private readonly users: RpcClient) {}

  /** Every module, also those switched off, with the permissions that a role can be given. */
  @Get()
  @ApiOkResponse({ type: [ModuleResponse] })
  async list(): Promise<ModuleResponse[]> {
    return this.users.send(ModulePatterns.list, {});
  }

  @Patch(':code')
  @ApiOkResponse({ type: ModuleResponse })
  async setModuleEnabled(
    @Param('code') code: string,
    @Body() dto: SetModuleEnabledDto,
  ): Promise<ModuleResponse> {
    return this.users.send(ModulePatterns.setEnabled, { ...dto, code });
  }
}
