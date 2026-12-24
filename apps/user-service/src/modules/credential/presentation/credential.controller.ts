import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  ChangePasswordMessage,
  CredentialPatterns,
  LoginDto,
  RefreshTokenDto,
} from '@app/contracts';
import type { OpenedSession, Session } from '@app/contracts';
import { PasswordUseCase } from '../application/password.use-case';
import { SessionUseCase } from '../application/session.use-case';

@Controller()
export class CredentialController {
  constructor(
    private readonly sessions: SessionUseCase,
    private readonly passwords: PasswordUseCase,
  ) {}

  @MessagePattern(CredentialPatterns.openSession)
  async openSession(@Payload() dto: LoginDto): Promise<OpenedSession> {
    return this.sessions.open(dto.email, dto.password);
  }

  @MessagePattern(CredentialPatterns.findSession)
  async findSession(@Payload() dto: RefreshTokenDto): Promise<Session> {
    return this.sessions.find(dto.refresh_token);
  }

  @MessagePattern(CredentialPatterns.closeSession)
  async closeSession(@Payload() dto: RefreshTokenDto): Promise<void> {
    await this.sessions.close(dto.refresh_token);
  }

  @MessagePattern(CredentialPatterns.changePassword)
  async changePassword(
    @Payload() message: ChangePasswordMessage,
  ): Promise<void> {
    await this.passwords.change(message);
  }
}
