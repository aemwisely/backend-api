import { AppError, Errors } from '@app/common';
import { uuidv7 } from 'uuidv7';

export interface UserChanges {
  email?: string;
  first_name?: string;
  last_name?: string | null;
  is_active?: boolean;
}

// The password is deliberately absent: its hash only ever goes into the database.
export class User {
  constructor(
    readonly id: string,
    readonly email: string,
    readonly first_name: string,
    readonly last_name: string | null,
    readonly is_active: boolean,
    readonly created_at: Date,
    readonly updated_at: Date,
  ) {}

  static create(
    email: string,
    firstName: string,
    lastName?: string | null,
  ): User {
    const now = new Date();
    return new User(
      uuidv7(),
      User.normalizeEmail(email),
      User.normalizeFirstName(firstName),
      User.normalizeLastName(lastName),
      true,
      now,
      now,
    );
  }

  // Applies the same rules as create to the given fields only.
  static normalizeChanges(changes: UserChanges): UserChanges {
    const { email, first_name, last_name, is_active } = changes;
    return {
      ...(email !== undefined && { email: User.normalizeEmail(email) }),
      ...(first_name !== undefined && {
        first_name: User.normalizeFirstName(first_name),
      }),
      ...(last_name !== undefined && {
        last_name: User.normalizeLastName(last_name),
      }),
      ...(is_active !== undefined && { is_active }),
    };
  }

  static normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private static normalizeFirstName(firstName: string): string {
    const trimmed = firstName.trim();
    if (!trimmed) {
      throw new AppError(
        Errors.user.invalidName,
        'First name must not be blank',
      );
    }
    return trimmed;
  }

  private static normalizeLastName(lastName?: string | null): string | null {
    return lastName?.trim() || null;
  }
}
