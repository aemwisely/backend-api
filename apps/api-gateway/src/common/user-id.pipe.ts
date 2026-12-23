import { ParseUUIDPipe } from '@nestjs/common';
import { AppError, Errors } from '@app/common';

export const userIdPipe = new ParseUUIDPipe({
  exceptionFactory: (reason) => new AppError(Errors.user.invalidId, reason),
});
