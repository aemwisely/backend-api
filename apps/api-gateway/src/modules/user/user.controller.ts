import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '@app/auth';
import { AppError, Errors } from '@app/common';
import {
  CommonFilter,
  CreateUserDto,
  UpdateUserDto,
  UserListResponse,
  UserPatterns,
  UserResponse,
} from '@app/contracts';
import { RpcClient } from '@app/messaging';

const userIdPipe = new ParseUUIDPipe({
  exceptionFactory: (reason) => new AppError(Errors.user.invalidId, reason),
});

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

  @Get()
  @ApiOkResponse({ type: UserListResponse })
  async list(@Query() filter: CommonFilter): Promise<UserListResponse> {
    return this.users.send(UserPatterns.list, filter);
  }

  @Get(':id')
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: UserResponse })
  async findById(@Param('id', userIdPipe) id: string): Promise<UserResponse> {
    return this.users.send(UserPatterns.findById, id);
  }

  @Patch(':id')
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: UserResponse })
  async update(
    @Param('id', userIdPipe) id: string,
    @Body() dto: UpdateUserDto,
  ): Promise<UserResponse> {
    return this.users.send(UserPatterns.update, { ...dto, id });
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiNoContentResponse()
  async delete(@Param('id', userIdPipe) id: string): Promise<void> {
    await this.users.send<void>(UserPatterns.delete, id);
  }
}
