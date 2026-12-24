import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Query,
  Req,
} from '@nestjs/common';
import {
  ApiNoContentResponse,
  ApiOkResponse,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { AppError, Errors, Permissions } from '@app/common';
import {
  CommonFilter,
  UpdateUserDto,
  UserListResponse,
  UserPatterns,
  UserResponse,
} from '@app/contracts';
import { RpcClient } from '@app/messaging';
import type { AuthorizedRequest } from '../../common/access/access';
import { RequirePermission } from '../../common/access/access.guard';
import { userIdPipe } from '../../common/id.pipe';

/**
 * Manages users, so every endpoint needs a permission. The caller's own account is
 * under /auth. SYSTEM users are never found here.
 */
@ApiTags('users')
@Controller('users')
export class UserController {
  constructor(private readonly users: RpcClient) {}

  @RequirePermission(Permissions.userRead)
  @Get()
  @ApiOkResponse({ type: UserListResponse })
  async list(@Query() filter: CommonFilter): Promise<UserListResponse> {
    return this.users.send(UserPatterns.list, {
      ...filter,
      include_system: false,
    });
  }

  @RequirePermission(Permissions.userRead)
  @Get(':id')
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: UserResponse })
  async findById(@Param('id', userIdPipe) id: string): Promise<UserResponse> {
    return this.users.send(UserPatterns.findById, {
      id,
      include_system: false,
    });
  }

  @RequirePermission(Permissions.userUpdate)
  @Patch(':id')
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: UserResponse })
  async update(
    @Param('id', userIdPipe) id: string,
    @Body() dto: UpdateUserDto,
  ): Promise<UserResponse> {
    return this.users.send(UserPatterns.update, {
      ...dto,
      id,
      include_system: false,
    });
  }

  @RequirePermission(Permissions.userDelete)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiNoContentResponse()
  async delete(
    @Req() { access }: AuthorizedRequest,
    @Param('id', userIdPipe) id: string,
  ): Promise<void> {
    if (access.isSelf(id)) {
      throw new AppError(
        Errors.auth.forbidden,
        'Users cannot delete themselves',
      );
    }
    await this.users.send<void>(UserPatterns.delete, {
      id,
      include_system: false,
    });
  }
}
