import { Injectable } from '@nestjs/common';
import { AppError, Errors } from '@app/common';
import { User } from '../../user/domain/user';
import { UserRepository } from '../../user/domain/user.repository';
import { CredentialRepository } from '../domain/credential.repository';
import { verifyPassword } from './password';

/** Per email, in a window of 15 minutes. A correct password starts again from zero. */
export const MAX_LOGIN_ATTEMPTS = 10;

@Injectable()
export class VerifyCredentialsUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly credentials: CredentialRepository,
  ) {}

  // An unknown email, a wrong password and an inactive user look the same to the caller, also in timing.
  async execute(rawEmail: string, password: string): Promise<User> {
    const email = User.normalizeEmail(rawEmail);
    // Counted before the check, so parallel guesses cannot slip through.
    const attempts = await this.credentials.countLoginAttempt(email);
    if (attempts > MAX_LOGIN_ATTEMPTS) {
      throw new AppError(
        Errors.auth.tooManyAttempts,
        `Attempt ${attempts} in this window`,
      );
    }

    const found = await this.users.findCredentialsByEmail(email);
    const matches = await verifyPassword(password, found?.passwordHash);
    if (!found || !matches) {
      throw new AppError(
        Errors.auth.invalidCredentials,
        found ? `Wrong password for user ${found.user.id}` : 'Unknown email',
      );
    }
    if (!found.user.is_active) {
      throw new AppError(
        Errors.auth.invalidCredentials,
        `User ${found.user.id} is inactive`,
      );
    }
    await this.credentials.clearLoginAttempts(email);
    return found.user;
  }
}
