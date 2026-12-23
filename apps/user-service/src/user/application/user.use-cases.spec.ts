import { Errors } from '@app/common';
import { User } from '../domain/user';
import { UserRepository } from '../domain/user.repository';
import { CreateUserUseCase } from './create-user.use-case';
import { GetUserUseCase } from './get-user.use-case';

class InMemoryUserRepository extends UserRepository {
  private readonly users = new Map<string, User>();

  async create(user: User): Promise<void> {
    this.users.set(user.id, user);
  }

  async findById(id: string): Promise<User | null> {
    return this.users.get(id) ?? null;
  }
}

describe('User use cases', () => {
  const repository = new InMemoryUserRepository();
  const createUser = new CreateUserUseCase(repository);
  const getUser = new GetUserUseCase(repository);

  it('normalizes and stores a user', async () => {
    const created = await createUser.execute({
      email: ' A@Example.com ',
      name: ' Ann ',
    });

    const found = await getUser.execute(created.id);

    expect(found).toMatchObject({ email: 'a@example.com', name: 'Ann' });
  });

  it('rejects a blank name', async () => {
    await expect(
      createUser.execute({ email: 'b@example.com', name: '   ' }),
    ).rejects.toMatchObject({ errorCode: Errors.user.invalidName });
  });

  it('reports not found for an unknown id', async () => {
    await expect(getUser.execute('missing')).rejects.toMatchObject({
      errorCode: Errors.user.notFound,
    });
  });
});
