import { randomUUID } from 'node:crypto';
import { AppError, Errors } from '@app/common';

export class User {
  constructor(
    readonly id: string,
    readonly email: string,
    readonly name: string,
    readonly createdAt: Date,
  ) {}

  static create(email: string, name: string): User {
    const trimmedName = name.trim();
    if (!trimmedName) {
      throw new AppError(Errors.user.invalidName, 'Name must not be blank');
    }
    return new User(
      randomUUID(),
      email.trim().toLowerCase(),
      trimmedName,
      new Date(),
    );
  }
}
