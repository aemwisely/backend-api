import { Injectable } from '@nestjs/common';
import { User } from '../domain/user';
import { UserRepository } from '../domain/user.repository';

@Injectable()
export class CreateUserUseCase {
  constructor(private readonly users: UserRepository) {}

  async execute(input: { email: string; name: string }): Promise<User> {
    const user = User.create(input.email, input.name);
    await this.users.create(user);
    return user;
  }
}
