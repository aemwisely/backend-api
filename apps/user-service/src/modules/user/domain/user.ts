import { randomUUID } from 'node:crypto';
import { AppError, Errors } from '@app/common';

export interface UserChanges {
  email?: string;
  name?: string;
}

export class User {
  constructor(
    readonly id: string,
    readonly email: string,
    readonly name: string,
    readonly createdAt: Date,
  ) {}

  static create(email: string, name: string): User {
    return new User(
      randomUUID(),
      User.normalizeEmail(email),
      User.normalizeName(name),
      new Date(),
    );
  }

  // Applies the same rules as create to the given fields only.
  static normalizeChanges({ email, name }: UserChanges): UserChanges {
    return {
      ...(email !== undefined && { email: User.normalizeEmail(email) }),
      ...(name !== undefined && { name: User.normalizeName(name) }),
    };
  }

  private static normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private static normalizeName(name: string): string {
    const trimmedName = name.trim();
    if (!trimmedName) {
      throw new AppError(Errors.user.invalidName, 'Name must not be blank');
    }
    return trimmedName;
  }
}
