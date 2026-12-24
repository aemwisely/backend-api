import { Errors } from '@app/common';
import { User } from '../../user/domain/user';
import { UserRepository } from '../../user/domain/user.repository';
import { CredentialRepository } from '../domain/credential.repository';
import { hashPassword, verifyPassword } from './password';
import { PasswordUseCase } from './password.use-case';
import { SessionUseCase } from './session.use-case';
import { hashToken } from './token';
import {
  MAX_LOGIN_ATTEMPTS,
  VerifyCredentialsUseCase,
} from './verify-credentials.use-case';

describe('Credential use cases', () => {
  const now = new Date();
  const user = new User('id-1', 'a@example.com', 'Ann', null, true, now, now);
  const users = {
    create: jest.fn(),
    queryUserPagination: jest.fn(),
    findCredentialsByEmail: jest.fn(),
    findById: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  } satisfies UserRepository;
  const credentials = {
    countLoginAttempt: jest.fn(),
    clearLoginAttempts: jest.fn(),
    createSession: jest.fn(),
    findSession: jest.fn(),
    deleteSession: jest.fn(),
    changePassword: jest.fn<Promise<void>, [string, string, string]>(),
  } satisfies CredentialRepository;

  const verify = new VerifyCredentialsUseCase(users, credentials);
  const sessions = new SessionUseCase(credentials, verify);
  const passwords = new PasswordUseCase(credentials, users, verify);

  let passwordHash: string;
  beforeAll(async () => {
    passwordHash = await hashPassword('secret-123');
  });
  beforeEach(() => {
    jest.resetAllMocks();
    credentials.countLoginAttempt.mockResolvedValue(1);
    users.findById.mockResolvedValue(user);
    users.findCredentialsByEmail.mockResolvedValue({ user, passwordHash });
  });

  it('verifies credentials, with one error for every mismatch', async () => {
    const invalid = { errorCode: Errors.auth.invalidCredentials };
    await expect(verify.execute(' A@Example.com', 'secret-123')).resolves.toBe(
      user,
    );
    expect(credentials.countLoginAttempt).toHaveBeenCalledWith(user.email);
    expect(credentials.clearLoginAttempts).toHaveBeenCalledTimes(1);

    await expect(verify.execute(user.email, 'wrong')).rejects.toMatchObject(
      invalid,
    );
    users.findCredentialsByEmail
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        user: { ...user, is_active: false },
        passwordHash,
      });
    for (const email of ['no@x.co', user.email]) {
      await expect(verify.execute(email, 'secret-123')).rejects.toMatchObject(
        invalid,
      );
    }
    expect(credentials.clearLoginAttempts).toHaveBeenCalledTimes(1);
  });

  it('refuses even the right password after too many attempts', async () => {
    credentials.countLoginAttempt.mockResolvedValue(MAX_LOGIN_ATTEMPTS + 1);
    await expect(
      verify.execute(user.email, 'secret-123'),
    ).rejects.toMatchObject({ errorCode: Errors.auth.tooManyAttempts });
    expect(users.findCredentialsByEmail).not.toHaveBeenCalled();
  });

  it('stores only the hash of a refresh token', async () => {
    credentials.createSession.mockResolvedValue('session-1');
    const { refresh_token, ...session } = await sessions.open(
      user.email,
      'secret-123',
    );
    expect(session).toEqual({ id: 'session-1', user_id: user.id });
    expect(credentials.createSession).toHaveBeenCalledWith(
      user.id,
      hashToken(refresh_token),
    );
    credentials.findSession.mockResolvedValue(null);
    await expect(sessions.find(refresh_token)).rejects.toMatchObject({
      errorCode: Errors.auth.invalidRefreshToken,
    });
  });

  it('changes a password only when the current one is right', async () => {
    const input = {
      user_id: user.id,
      session_id: 's',
      new_password: 'new-123456',
    };
    await expect(
      passwords.change({ ...input, current_password: 'wrong' }),
    ).rejects.toMatchObject({ errorCode: Errors.auth.wrongPassword });
    expect(credentials.changePassword).not.toHaveBeenCalled();

    await passwords.change({ ...input, current_password: 'secret-123' });
    const [id, hash, keep] = credentials.changePassword.mock.calls[0];
    expect([id, keep]).toEqual([user.id, 's']);
    await expect(verifyPassword('new-123456', hash)).resolves.toBe(true);
  });
});
