import { Injectable } from '@nestjs/common';
import { AppError, Errors } from '@app/common';
import { User, UserChanges } from '../domain/user';
import { UserRepository } from '../domain/user.repository';

@Injectable()
export class UpdateUserUseCase {
  constructor(private readonly users: UserRepository) {}

  async execute(id: string, input: UserChanges): Promise<User> {
    const user = await this.users.update(id, User.normalizeChanges(input));
    if (!user) {
      throw new AppError(Errors.user.notFound, `User ${id} not found`);
    }
    return user;
  }
}
