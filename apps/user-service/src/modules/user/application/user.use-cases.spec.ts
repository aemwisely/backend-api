import { Errors } from '@app/common';
import { CommonFilter } from '@app/contracts';
import { User } from '../domain/user';
import { UserRepository } from '../domain/user.repository';
import { CreateUserUseCase } from './create-user.use-case';
import { DeleteUserUseCase } from './delete-user.use-case';
import { GetUserUseCase } from './get-user.use-case';
import { ListUsersUseCase } from './list-users.use-case';
import { UpdateUserUseCase } from './update-user.use-case';

describe('User use cases', () => {
  const user = new User('id-1', 'a@example.com', 'Ann', new Date());
  const notFound = { errorCode: Errors.user.notFound };
  const invalidName = { errorCode: Errors.user.invalidName };

  const repository = {
    create: jest.fn(),
    queryUserPagination: jest.fn(),
    findById: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  } satisfies UserRepository;

  beforeEach(() => jest.resetAllMocks());

  it('normalizes and stores a user', async () => {
    const created = await new CreateUserUseCase(repository).execute({
      email: ' A@Example.com ',
      name: ' Ann ',
    });

    expect(created).toMatchObject({ email: 'a@example.com', name: 'Ann' });
    expect(created.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/);
    expect(repository.create).toHaveBeenCalledWith(created);
  });

  it('rejects a blank name without storing', async () => {
    await expect(
      new CreateUserUseCase(repository).execute({
        email: 'b@example.com',
        name: '   ',
      }),
    ).rejects.toMatchObject(invalidName);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('passes the filter to the repository', async () => {
    const filter = new CommonFilter();
    repository.queryUserPagination.mockResolvedValue([[user], 1]);

    await expect(
      new ListUsersUseCase(repository).execute(filter),
    ).resolves.toEqual([[user], 1]);
    expect(repository.queryUserPagination).toHaveBeenCalledWith(filter);
  });

  it('gets a user, or reports not found', async () => {
    const getUser = new GetUserUseCase(repository);
    repository.findById.mockResolvedValueOnce(user).mockResolvedValueOnce(null);

    await expect(getUser.execute(user.id)).resolves.toBe(user);
    await expect(getUser.execute('missing')).rejects.toMatchObject(notFound);
  });

  it('updates only the given fields, normalized', async () => {
    const updateUser = new UpdateUserUseCase(repository);
    repository.update.mockResolvedValueOnce(user).mockResolvedValueOnce(null);

    await expect(updateUser.execute(user.id, { name: ' Kat ' })).resolves.toBe(
      user,
    );
    expect(repository.update).toHaveBeenCalledWith(user.id, { name: 'Kat' });

    await expect(updateUser.execute('missing', {})).rejects.toMatchObject(
      notFound,
    );
    await expect(
      updateUser.execute(user.id, { name: ' ' }),
    ).rejects.toMatchObject(invalidName);
  });

  it('deletes a user, or reports not found', async () => {
    const deleteUser = new DeleteUserUseCase(repository);
    repository.delete.mockResolvedValueOnce(true).mockResolvedValueOnce(false);

    await expect(deleteUser.execute(user.id)).resolves.toBeUndefined();
    await expect(deleteUser.execute('missing')).rejects.toMatchObject(notFound);
  });
});
