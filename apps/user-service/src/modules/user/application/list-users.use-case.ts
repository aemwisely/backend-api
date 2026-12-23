import { Injectable } from '@nestjs/common';
import type { CommonFilter } from '@app/contracts';
import { User } from '../domain/user';
import { UserRepository } from '../domain/user.repository';

@Injectable()
export class ListUsersUseCase {
  constructor(private readonly users: UserRepository) {}

  async execute(
    filter: CommonFilter,
    includeSystem: boolean,
  ): Promise<[User[], number]> {
    return this.users.queryUserPagination(filter, includeSystem);
  }
}
