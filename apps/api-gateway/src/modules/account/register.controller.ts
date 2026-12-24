import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '@app/auth';
import { CreateUserDto, UserPatterns, UserResponse } from '@app/contracts';
import { RpcClient } from '@app/messaging';

@ApiTags('auth')
@Public()
@Controller('auth/register')
export class RegisterController {
  constructor(private readonly users: RpcClient) {}

  @Post()
  @ApiCreatedResponse({ type: UserResponse })
  async register(@Body() dto: CreateUserDto): Promise<UserResponse> {
    return this.users.send(UserPatterns.create, dto);
  }
}
