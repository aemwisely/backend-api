import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { AppError, Errors } from '@app/common';
import { CreateUserDto, UserPatterns, UserResponse } from '@app/contracts';
import { RpcClient } from '@app/messaging';

@Controller('users')
export class UsersController {
  constructor(private readonly users: RpcClient) {}

  @Post()
  async create(@Body() dto: CreateUserDto): Promise<UserResponse> {
    return this.users.send(UserPatterns.create, dto);
  }

  @Get(':id')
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
