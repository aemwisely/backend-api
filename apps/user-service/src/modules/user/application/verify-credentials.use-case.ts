import { Injectable } from '@nestjs/common';
import { AppError, Errors } from '@app/common';
import { User } from '../domain/user';
import { UserRepository } from '../domain/user.repository';
import { verifyPassword } from './password';

@Injectable()
export class VerifyCredentialsUseCase {
  constructor(private readonly users: UserRepository) {}

  // An unknown email, a wrong password and an inactive user look the same to the caller, also in timing.
  async execute(email: string, password: string): Promise<User> {
    const found = await this.users.findCredentialsByEmail(
      User.normalizeEmail(email),
    );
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
    return found.user;
  }
}
