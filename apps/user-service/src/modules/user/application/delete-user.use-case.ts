import { Injectable } from '@nestjs/common';
import { AppError, Errors } from '@app/common';
import { UserRepository } from '../domain/user.repository';

@Injectable()
export class DeleteUserUseCase {
  constructor(private readonly users: UserRepository) {}

  async execute(id: string, includeSystem: boolean): Promise<void> {
    const visible = await this.users.findById(id, includeSystem);
    if (!visible || !(await this.users.delete(id))) {
      throw new AppError(Errors.user.notFound, `User ${id} not found`);
    }
  }
}
