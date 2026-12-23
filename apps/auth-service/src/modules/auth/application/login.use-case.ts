import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ACCESS_TOKEN_TTL_SECONDS } from '@app/auth';
import {
  LoginDto,
  TokenResponse,
  UserPatterns,
  UserResponse,
} from '@app/contracts';
import { RpcClient } from '@app/messaging';

@Injectable()
export class LoginUseCase {
  constructor(
    private readonly users: RpcClient,
    private readonly jwt: JwtService,
  ) {}

  // user-service owns the password hashes, so it does the check.
  async execute(input: LoginDto): Promise<TokenResponse> {
    const { id } = await this.users.send<UserResponse>(
      UserPatterns.verifyCredentials,
      input,
    );

    return {
      access_token: await this.jwt.signAsync({}, { subject: id }),
      token_type: 'Bearer',
      expires_in: ACCESS_TOKEN_TTL_SECONDS,
    };
  }
}
