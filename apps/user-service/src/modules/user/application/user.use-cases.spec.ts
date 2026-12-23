import { Errors } from '@app/common';
import { CommonFilter } from '@app/contracts';
import { User } from '../domain/user';
import { UserRepository } from '../domain/user.repository';
import { CreateUserUseCase } from './create-user.use-case';
import { DeleteUserUseCase } from './delete-user.use-case';
import { GetUserUseCase } from './get-user.use-case';
import { ListUsersUseCase } from './list-users.use-case';
import { hashPassword, verifyPassword } from './password';
import { UpdateUserUseCase } from './update-user.use-case';
import { VerifyCredentialsUseCase } from './verify-credentials.use-case';

describe('User use cases', () => {
  const user = new User(
    'id-1',
    'a@example.com',
    'Ann',
    null,
    true,
    new Date(),
    new Date(),
  );
  const notFound = { errorCode: Errors.user.notFound };
  const invalidName = { errorCode: Errors.user.invalidName };

  const repository = {
    create: jest.fn<Promise<void>, [User, string]>(),
    queryUserPagination: jest.fn(),
    findCredentialsByEmail: jest.fn(),
    findById: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  } satisfies UserRepository;

  beforeEach(() => jest.resetAllMocks());

  it('normalizes and stores a user', async () => {
    const created = await new CreateUserUseCase(repository).execute({
      email: ' A@Example.com ',
      first_name: ' Ann ',
      last_name: ' ',
      password: 'secret-123',
    });

    expect(created).toMatchObject({
      email: 'a@example.com',
      first_name: 'Ann',
      last_name: null,
      is_active: true,
    });
    expect(created.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/);
    expect(created).not.toHaveProperty('password');

    const [stored, passwordHash] = repository.create.mock.calls[0];
    expect(stored).toBe(created);
    expect(passwordHash).not.toContain('secret-123');
    await expect(verifyPassword('secret-123', passwordHash)).resolves.toBe(
      true,
    );
  });

  it('rejects a blank name without storing', async () => {
    await expect(
      new CreateUserUseCase(repository).execute({
        email: 'b@example.com',
        first_name: '   ',
        password: 'secret-123',
      }),
    ).rejects.toMatchObject(invalidName);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('passes the filter to the repository', async () => {
    const filter = new CommonFilter();
    repository.queryUserPagination.mockResolvedValue([[user], 1]);

    await expect(
      new ListUsersUseCase(repository).execute(filter, false),
    ).resolves.toEqual([[user], 1]);
    expect(repository.queryUserPagination).toHaveBeenCalledWith(filter, false);
  });

  it('gets a user, or reports not found', async () => {
    const getUser = new GetUserUseCase(repository);
    repository.findById.mockResolvedValueOnce(user).mockResolvedValueOnce(null);

    await expect(getUser.execute(user.id, false)).resolves.toBe(user);
    await expect(getUser.execute('missing', false)).rejects.toMatchObject(
      notFound,
    );
  });

  it('updates only the given fields, normalized', async () => {
    const updateUser = new UpdateUserUseCase(repository);
    repository.findById.mockResolvedValueOnce(user).mockResolvedValueOnce(null);
    repository.update.mockResolvedValueOnce(user);

    await expect(
      updateUser.execute(user.id, { first_name: ' Kat ' }, false),
    ).resolves.toBe(user);
    expect(repository.update).toHaveBeenCalledWith(user.id, {
      first_name: 'Kat',
    });

    await expect(
      updateUser.execute('missing', {}, false),
    ).rejects.toMatchObject(notFound);
    await expect(
      updateUser.execute(user.id, { first_name: ' ' }, false),
    ).rejects.toMatchObject(invalidName);
  });

  it('deletes a user, or reports not found', async () => {
    const deleteUser = new DeleteUserUseCase(repository);
    repository.findById.mockResolvedValueOnce(user).mockResolvedValueOnce(null);
    repository.delete.mockResolvedValueOnce(true);

    await expect(deleteUser.execute(user.id, false)).resolves.toBeUndefined();
    await expect(deleteUser.execute('missing', false)).rejects.toMatchObject(
      notFound,
    );
    // A hidden SYSTEM user looks missing and must stay untouched.
    expect(repository.delete).toHaveBeenCalledTimes(1);
  });

  it('verifies credentials, with one error for every mismatch', async () => {
    const verify = new VerifyCredentialsUseCase(repository);
    const invalid = { errorCode: Errors.auth.invalidCredentials };
    const passwordHash = await hashPassword('secret-123');
    repository.findCredentialsByEmail
      .mockResolvedValueOnce({ user, passwordHash })
      .mockResolvedValueOnce({ user, passwordHash })
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        user: { ...user, is_active: false },
        passwordHash,
      });

    await expect(verify.execute(' A@Example.com', 'secret-123')).resolves.toBe(
      user,
    );
    expect(repository.findCredentialsByEmail).toHaveBeenCalledWith(
      'a@example.com',
    );
    await expect(verify.execute(user.email, 'wrong')).rejects.toMatchObject(
      invalid,
    );
    await expect(verify.execute('no@x.co', 'secret-123')).rejects.toMatchObject(
      invalid,
    );
    await expect(
      verify.execute(user.email, 'secret-123'),
    ).rejects.toMatchObject(invalid);
  });
});
