import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import { AppError, Errors } from '@app/common';
import type { Response } from 'express';

// Every HTTP error leaves as { error_code, error_message }. Reasons are logged, not returned.
@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpErrorFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const error = this.toAppError(exception);
    // Framework errors such as 413 keep their own status.
    const status = this.frameworkStatus(exception) ?? error.status;
    const entry = { error_code: error.errorCode, detail: error.detail };

    if (status >= 500) {
      this.logger.error({ ...entry, err: exception }, 'Request failed');
    } else {
      this.logger.warn(entry, 'Request rejected');
    }

    host.switchToHttp().getResponse<Response>().status(status).json({
      error_code: error.errorCode,
      error_message: error.publicMessage,
    });
  }

  // HttpException, or a raw Express body-parser error carrying a 4xx statusCode.
  private frameworkStatus(exception: unknown): number | undefined {
    if (exception instanceof HttpException) return exception.getStatus();
    const status = (exception as { statusCode?: unknown } | null)?.statusCode;
    return typeof status === 'number' && status >= 400 && status < 500
      ? status
      : undefined;
  }

  private toAppError(exception: unknown): AppError {
    if (exception instanceof AppError) return exception;
    const status = this.frameworkStatus(exception);
    if (!status) {
      return new AppError(Errors.system.internal, 'Unhandled error');
    }
    const code =
      status === 404
        ? Errors.system.notFound
        : status < 500
          ? Errors.system.badRequest
          : Errors.system.internal;
    // Other framework messages can quote the raw body, which may hold secrets.
    const detail =
      status === 404
        ? (exception as Error).message
        : `Request rejected by framework (${status})`;
    return new AppError(code, detail);
  }
}
