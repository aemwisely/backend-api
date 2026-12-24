import { Injectable } from '@nestjs/common';
import { AppError, Errors } from '@app/common';
import type { OpenedSession, Session } from '@app/contracts';
import { CredentialRepository } from '../domain/credential.repository';
import { hashToken, newToken } from './token';
import { VerifyCredentialsUseCase } from './verify-credentials.use-case';

// The refresh token is not rotated. It stays the same until the session ends, so parallel
// refreshes are safe, and ending the session makes it worthless at once.
@Injectable()
export class SessionUseCase {
  constructor(
    private readonly credentials: CredentialRepository,
    private readonly verify: VerifyCredentialsUseCase,
  ) {}

  async open(email: string, password: string): Promise<OpenedSession> {
    const user = await this.verify.execute(email, password);
    const refresh_token = newToken();
    const id = await this.credentials.createSession(
      user.id,
      hashToken(refresh_token),
    );
    return { id, user_id: user.id, refresh_token };
  }

  async find(refreshToken: string): Promise<Session> {
    const session = await this.credentials.findSession(hashToken(refreshToken));
    if (!session) {
      throw new AppError(
        Errors.auth.invalidRefreshToken,
        'Unknown or expired session, or inactive user',
      );
    }
    return session;
  }

  /** Succeeds for an unknown token too: the session is closed either way. */
  async close(refreshToken: string): Promise<void> {
    await this.credentials.deleteSession(hashToken(refreshToken));
  }
}
