import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  AuthPatterns,
  LoginDto,
  LoginResponse,
  RefreshTokenDto,
  TokenResponse,
} from '@app/contracts';
import { TokenUseCase } from '../application/token.use-case';

@Controller()
export class AuthController {
  constructor(private readonly tokens: TokenUseCase) {}

  @MessagePattern(AuthPatterns.login)
  async login(@Payload() dto: LoginDto): Promise<LoginResponse> {
    return this.tokens.login(dto);
  }

  @MessagePattern(AuthPatterns.refresh)
  async refresh(@Payload() dto: RefreshTokenDto): Promise<TokenResponse> {
    return this.tokens.refresh(dto);
  }

  @MessagePattern(AuthPatterns.logout)
  async logout(@Payload() dto: RefreshTokenDto): Promise<void> {
    await this.tokens.logout(dto);
  }
}
