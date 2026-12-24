import { AppError, Errors, ErrorType } from './errors';

describe('error registry', () => {
  const codes = Object.values(Errors).flatMap((group) => Object.values(group));

  it('has unique six digit codes', () => {
    expect(codes.every((code) => /^\d{6}$/.test(code))).toBe(true);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('gives every status its own type code', () => {
    const types = Object.values(ErrorType).map((type) => type.code);
    expect(new Set(types).size).toBe(types.length);
    expect(new AppError(Errors.auth.tooManyAttempts, '').status).toBe(429);
  });

  it('derives status and generic message, keeping detail private', () => {
    const error = new AppError(Errors.user.emailTaken, 'a@b.co is taken');

    expect(error).toMatchObject({
      errorCode: '024901',
      status: 409,
      publicMessage: 'Conflict, please try again',
      detail: 'a@b.co is taken',
    });
  });
});
