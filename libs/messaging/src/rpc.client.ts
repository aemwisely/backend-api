import { ClientProxy } from '@nestjs/microservices';
import { AppError, Errors } from '@app/common';
import { firstValueFrom, timeout, TimeoutError } from 'rxjs';
import { RPC_TIMEOUT_MS } from './rmq.options';
import { RpcErrorPayload } from './rpc-exception.filter';

export class RpcClient {
  constructor(private readonly client: ClientProxy) {}

  async send<TResult>(pattern: string, data: unknown): Promise<TResult> {
    try {
      return await firstValueFrom(
        this.client.send<TResult>(pattern, data).pipe(timeout(RPC_TIMEOUT_MS)),
        // A void handler replies without a value; that is a success, not an EmptyError.
        { defaultValue: undefined as TResult },
      );
    } catch (error) {
      throw this.toAppError(pattern, error);
    }
  }

  async close(): Promise<void> {
    await this.client.close();
  }

  private toAppError(pattern: string, error: unknown): AppError {
    if (error instanceof TimeoutError) {
      return new AppError(
        Errors.system.timeout,
        `RPC ${pattern} timed out after ${RPC_TIMEOUT_MS}ms`,
      );
    }
    const payload = error as Partial<RpcErrorPayload> | undefined;
    if (payload?.error_code) {
      return new AppError(payload.error_code, payload.detail ?? pattern);
    }
    const reason =
      (error as { err?: Error } | undefined)?.err?.message ??
      (error as Error | undefined)?.message ??
      'no error message from client';
    return new AppError(
      Errors.system.unavailable,
      `RPC ${pattern} failed: ${reason}`,
    );
  }
}
