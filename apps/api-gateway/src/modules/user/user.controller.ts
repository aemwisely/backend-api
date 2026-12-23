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
  Query,
  Req,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '@app/auth';
import { AppError, Errors, Permissions } from '@app/common';
import {
  CommonFilter,
  CreateUserDto,
  MenuResponse,
  RolePatterns,
  UpdateUserDto,
  UserListResponse,
  UserPatterns,
  UserResponse,
} from '@app/contracts';
import { RpcClient } from '@app/messaging';
import type { AuthorizedRequest } from '../../common/access/access';
import { RequirePermission } from '../../common/access/access.guard';
import { userIdPipe } from '../../common/id.pipe';

@ApiTags('users')
@Controller('users')
export class UserController {
  constructor(private readonly users: RpcClient) {}

  @Public()
  @Post()
  @ApiCreatedResponse({ type: UserResponse })
  async create(@Body() dto: CreateUserDto): Promise<UserResponse> {
    return this.users.send(UserPatterns.create, dto);
  }

  @RequirePermission(Permissions.userRead)
  @Get()
  @ApiOkResponse({ type: UserListResponse })
  async list(
    @Req() { access }: AuthorizedRequest,
    @Query() filter: CommonFilter,
  ): Promise<UserListResponse> {
    return this.users.send(UserPatterns.list, {
      ...filter,
      include_system: access.isSystem,
    });
  }

  // Must stay above ':id', which would otherwise match "me".
  @Get('me')
  @ApiOkResponse({ type: UserResponse })
  async me(@Req() { user, access }: AuthorizedRequest): Promise<UserResponse> {
    return this.users.send(UserPatterns.findById, {
      id: user.sub,
      include_system: access.isSystem,
    });
  }

  /** The menus to show the caller, each with the permissions the caller has on it. */
  @Get('me/menus')
  @ApiOkResponse({ type: [MenuResponse] })
  async myMenus(@Req() { user }: AuthorizedRequest): Promise<MenuResponse[]> {
    return this.users.send(RolePatterns.getUserMenus, user.sub);
  }

  @Get(':id')
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: UserResponse })
  async findById(
    @Req() { access }: AuthorizedRequest,
    @Param('id', userIdPipe) id: string,
  ): Promise<UserResponse> {
    if (!access.isSelf(id)) access.assertCan(Permissions.userRead);
    return this.users.send(UserPatterns.findById, {
      id,
      include_system: access.isSystem,
    });
  }

  @Patch(':id')
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: UserResponse })
  async update(
    @Req() { access }: AuthorizedRequest,
    @Param('id', userIdPipe) id: string,
    @Body() dto: UpdateUserDto,
  ): Promise<UserResponse> {
    if (!access.isSelf(id)) access.assertCan(Permissions.userUpdate);
    return this.users.send(UserPatterns.update, {
      ...dto,
      id,
      include_system: access.isSystem,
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
      include_system: access.isSystem,
    });
  }
}
