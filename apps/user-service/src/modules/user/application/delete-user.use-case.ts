import { Injectable } from '@nestjs/common';
import { AppError, Errors } from '@app/common';
import { UserRepository } from '../domain/user.repository';

@Injectable()
export class DeleteUserUseCase {
  constructor(private readonly users: UserRepository) {}

  async execute(id: string): Promise<void> {
    if (!(await this.users.delete(id))) {
      throw new AppError(Errors.user.notFound, `User ${id} not found`);
    }
  }
}
