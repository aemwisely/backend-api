import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiOkResponse,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { AppError, Errors } from '@app/common';
import { CreateUserDto, UserPatterns, UserResponse } from '@app/contracts';
import { RpcClient } from '@app/messaging';

@ApiTags('users')
@Controller('users')
export class UserController {
  constructor(private readonly users: RpcClient) {}

  @Post()
  @ApiCreatedResponse({ type: UserResponse })
  async create(@Body() dto: CreateUserDto): Promise<UserResponse> {
    return this.users.send(UserPatterns.create, dto);
  }

  @Get(':id')
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: UserResponse })
  async findById(
    @Param(
      'id',
      new ParseUUIDPipe({
        exceptionFactory: (reason) =>
          new AppError(Errors.user.invalidId, reason),
      }),
    )
    id: string,
  ): Promise<UserResponse> {
    return this.users.send(UserPatterns.findById, id);
  }
}
