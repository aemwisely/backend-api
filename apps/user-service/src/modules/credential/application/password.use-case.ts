import { Injectable } from '@nestjs/common';
import { AppError, Errors } from '@app/common';
import { UserRepository } from '../../user/domain/user.repository';
import { CredentialRepository } from '../domain/credential.repository';
import { hashPassword } from './password';
import { VerifyCredentialsUseCase } from './verify-credentials.use-case';

export interface ChangePasswordInput {
  user_id: string;
  session_id: string;
  current_password: string;
  new_password: string;
}

@Injectable()
export class PasswordUseCase {
  constructor(
    private readonly credentials: CredentialRepository,
    private readonly users: UserRepository,
    private readonly verify: VerifyCredentialsUseCase,
  ) {}

  async change(input: ChangePasswordInput): Promise<void> {
    const user = await this.users.findById(input.user_id, true);
    if (!user) {
      throw new AppError(
        Errors.user.notFound,
        `User ${input.user_id} not found`,
      );
    }
    try {
      await this.verify.execute(user.email, input.current_password);
    } catch (error) {
      // Not a 401: the caller is logged in and must stay so.
      throw error instanceof AppError &&
        error.errorCode === Errors.auth.invalidCredentials
        ? new AppError(Errors.auth.wrongPassword, error.detail)
        : error;
    }
    await this.credentials.changePassword(
      user.id,
      await hashPassword(input.new_password),
      input.session_id,
    );
  }
}
