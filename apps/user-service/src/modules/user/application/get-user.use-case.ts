import { Injectable } from '@nestjs/common';
import { AppError, Errors } from '@app/common';
import { User } from '../domain/user';
import { UserRepository } from '../domain/user.repository';

@Injectable()
export class GetUserUseCase {
  constructor(private readonly users: UserRepository) {}

  async execute(id: string, includeSystem: boolean): Promise<User> {
    const user = await this.users.findById(id, includeSystem);
    if (!user) {
      throw new AppError(Errors.user.notFound, `User ${id} not found`);
    }
    return user;
  }
}
