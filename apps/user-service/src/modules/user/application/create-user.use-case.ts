import { Injectable } from '@nestjs/common';
import { User } from '../domain/user';
import { UserRepository } from '../domain/user.repository';
import { hashPassword } from '../../credential/application/password';

export interface CreateUserInput {
  email: string;
  first_name: string;
  last_name?: string | null;
  password: string;
}

@Injectable()
export class CreateUserUseCase {
  constructor(private readonly users: UserRepository) {}

  async execute(input: CreateUserInput): Promise<User> {
    const user = User.create(input.email, input.first_name, input.last_name);
    await this.users.create(user, await hashPassword(input.password));
    return user;
  }
}
