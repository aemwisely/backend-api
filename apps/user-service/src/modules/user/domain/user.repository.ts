import { User } from './user';

// Port. An abstract class (not an interface) so it also works as the DI token.
export abstract class UserRepository {
  /** @throws AppError (user.emailTaken) when the email is already taken */
  abstract create(user: User): Promise<void>;
  abstract findById(id: string): Promise<User | null>;
}
