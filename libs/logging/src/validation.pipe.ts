import { ValidationPipe, ValidationPipeOptions } from '@nestjs/common';
import { AppError, Errors } from '@app/common';
import { ValidationError } from 'class-validator';

export class AppValidationPipe extends ValidationPipe {
  constructor(options: ValidationPipeOptions = {}) {
    super({
      whitelist: true,
      transform: true,
      ...options,
      exceptionFactory: (errors: ValidationError[]) =>
        AppValidationPipe.toAppError(errors),
    });
  }

  private static toAppError(errors: ValidationError[]): AppError {
    const [first] = errors;
    const context = Object.values(first?.contexts ?? {})[0] as
      { errorCode?: string } | undefined;
    // Property names and rule names only: rejected values may be secrets.
    const detail = errors
      .map(
        (error) =>
          `${error.property}: ${Object.keys(error.constraints ?? {}).join(', ')}`,
      )
      .join('; ');
    return new AppError(context?.errorCode ?? Errors.system.badRequest, detail);
  }
}
