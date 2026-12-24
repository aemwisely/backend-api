import {
  CanActivate,
  ExecutionContext,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { AppError, Errors } from '@app/common';
import type { Request } from 'express';

export const IS_PUBLIC = 'auth:is-public';

/** Lets an endpoint, or a whole controller, be called without a token. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

export interface AccessTokenClaims {
  /** User id */
  sub: string;
  /** Session id: the token is worthless to the gateway once this session has ended. */
  sid: string;
  iat: number;
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  user: AccessTokenClaims;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = /^Bearer (\S+)$/i.exec(
      request.headers.authorization ?? '',
    )?.[1];
    if (!token) {
      throw new AppError(Errors.auth.invalidToken, 'Bearer token is missing');
    }
    try {
      request.user = await this.jwt.verifyAsync<AccessTokenClaims>(token);
    } catch (error) {
      throw new AppError(Errors.auth.invalidToken, (error as Error).message);
    }
    return true;
  }
}
