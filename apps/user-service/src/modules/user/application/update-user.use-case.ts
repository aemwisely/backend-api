import { Injectable } from '@nestjs/common';
import { AppError, Errors } from '@app/common';
import { User, UserChanges } from '../domain/user';
import { UserRepository } from '../domain/user.repository';

@Injectable()
export class UpdateUserUseCase {
  constructor(private readonly users: UserRepository) {}

  async execute(
    id: string,
    input: UserChanges,
    includeSystem: boolean,
  ): Promise<User> {
    const changes = User.normalizeChanges(input);
    const visible = await this.users.findById(id, includeSystem);
    const user = visible && (await this.users.update(id, changes));
    if (!user) {
      throw new AppError(Errors.user.notFound, `User ${id} not found`);
    }
    return user;
  }
}
