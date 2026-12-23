import { Catch, ExceptionFilter, Logger } from '@nestjs/common';
import { AppError, Errors } from '@app/common';
import { Observable, throwError } from 'rxjs';

// The one error shape that crosses the queue. `detail` stays between services.
export interface RpcErrorPayload {
  error_code: string;
  detail: string;
}

@Catch()
export class RpcExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(RpcExceptionFilter.name);

  catch(exception: unknown): Observable<never> {
    const error = this.toPayload(exception);
    return throwError(() => error);
  }

  private toPayload(exception: unknown): RpcErrorPayload {
    if (exception instanceof AppError) {
      const { errorCode: error_code, detail } = exception;
      this.logger.warn({ error_code, detail }, 'Request rejected');
      return { error_code, detail };
    }
    const error_code = Errors.system.internal;
    this.logger.error({ error_code, err: exception }, 'Unhandled error');
    return { error_code, detail: 'Unhandled error in service' };
  }
}
