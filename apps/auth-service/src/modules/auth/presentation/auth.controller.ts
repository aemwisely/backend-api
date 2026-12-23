import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AuthPatterns, LoginDto, TokenResponse } from '@app/contracts';
import { LoginUseCase } from '../application/login.use-case';

@Controller()
export class AuthController {
  constructor(private readonly loginUser: LoginUseCase) {}

  @MessagePattern(AuthPatterns.login)
  async login(@Payload() dto: LoginDto): Promise<TokenResponse> {
    return this.loginUser.execute(dto);
  }
}
