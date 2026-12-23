import { ParseUUIDPipe } from '@nestjs/common';
import { AppError, Errors } from '@app/common';

const idPipe = (errorCode: string) =>
  new ParseUUIDPipe({
    exceptionFactory: (reason) => new AppError(errorCode, reason),
  });

export const userIdPipe = idPipe(Errors.user.invalidId);
export const roleIdPipe = idPipe(Errors.role.invalidId);
