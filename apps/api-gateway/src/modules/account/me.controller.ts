import { Body, Controller, Get, Patch, Req } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import {
  MenuResponse,
  RolePatterns,
  UpdateUserDto,
  UserPatterns,
  UserResponse,
} from '@app/contracts';
import { RpcClient } from '@app/messaging';
import type { AuthorizedRequest } from '../../common/access/access';

/** Needs a login but no permission. include_system: SYSTEM users may see themselves. */
@ApiTags('auth')
@Controller('auth/me')
export class MeController {
  constructor(private readonly users: RpcClient) {}

  @Get()
  @ApiOkResponse({ type: UserResponse })
  async read(@Req() { user }: AuthorizedRequest): Promise<UserResponse> {
    return this.users.send(UserPatterns.findById, {
      id: user.sub,
      include_system: true,
    });
  }

  @Patch()
  @ApiOkResponse({ type: UserResponse })
  async update(
    @Req() { user }: AuthorizedRequest,
    @Body() dto: UpdateUserDto,
  ): Promise<UserResponse> {
    return this.users.send(UserPatterns.update, {
      ...dto,
      id: user.sub,
      include_system: true,
    });
  }

  /** The menus to show the caller, each with the permissions the caller has on it. */
  @Get('menus')
  @ApiOkResponse({ type: [MenuResponse] })
  async menus(@Req() { user }: AuthorizedRequest): Promise<MenuResponse[]> {
    return this.users.send(RolePatterns.getUserMenus, {
      user_id: user.sub,
      session_id: user.sid,
    });
  }
}
