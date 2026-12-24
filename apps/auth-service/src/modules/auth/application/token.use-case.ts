import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ACCESS_TOKEN_TTL_SECONDS } from '@app/auth';
import {
  CredentialPatterns,
  LoginDto,
  LoginResponse,
  OpenedSession,
  RefreshTokenDto,
  Session,
  TokenResponse,
} from '@app/contracts';
import { RpcClient } from '@app/messaging';

// user-service owns the password hashes and the sessions. This service only signs tokens.
@Injectable()
export class TokenUseCase {
  constructor(
    private readonly users: RpcClient,
    private readonly jwt: JwtService,
  ) {}

  async login(input: LoginDto): Promise<LoginResponse> {
    const session = await this.users.send<OpenedSession>(
      CredentialPatterns.openSession,
      input,
    );
    return {
      ...(await this.sign(session)),
      refresh_token: session.refresh_token,
    };
  }

  async refresh(input: RefreshTokenDto): Promise<TokenResponse> {
    return this.sign(
      await this.users.send<Session>(CredentialPatterns.findSession, input),
    );
  }

  async logout(input: RefreshTokenDto): Promise<void> {
    await this.users.send<void>(CredentialPatterns.closeSession, input);
  }

  private async sign({ id, user_id }: Session): Promise<TokenResponse> {
    return {
      access_token: await this.jwt.signAsync({ sid: id }, { subject: user_id }),
      token_type: 'Bearer',
      expires_in: ACCESS_TOKEN_TTL_SECONDS,
    };
  }
}
