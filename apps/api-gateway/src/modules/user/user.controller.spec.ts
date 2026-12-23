import { INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import type { AuthenticatedRequest } from '@app/auth';
import { RolePatterns, UserAccess, UserPatterns } from '@app/contracts';
import { RpcClient } from '@app/messaging';
import type { NextFunction, Response } from 'express';
import type { Server } from 'node:http';
import request from 'supertest';
import { AccessGuard } from '../../common/access/access.guard';
import { HttpErrorFilter } from '../../common/filters/http-error.filter';
import { RoleController } from '../role/role.controller';
import { UserController } from './user.controller';

const SELF = '019b0000-0000-7000-8000-00000000000a';
const OTHER = '019b0000-0000-7000-8000-00000000000b';

const USER: UserAccess = { is_system: false, permissions: [] };
const ADMIN: UserAccess = {
  is_system: false,
  permissions: ['user:read', 'user:delete'],
};
const SYSTEM: UserAccess = { is_system: true, permissions: [] };

describe('user and role endpoints', () => {
  const send = jest.fn();
  let app: INestApplication<Server>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [UserController, RoleController],
      providers: [
        { provide: RpcClient, useValue: { send } },
        { provide: APP_GUARD, useClass: AccessGuard },
      ],
    }).compile();
    app = module.createNestApplication({ logger: false });
    app.useGlobalFilters(new HttpErrorFilter());
    // Stands in for JwtAuthGuard, which has its own tests.
    app.use((req: AuthenticatedRequest, _: Response, next: NextFunction) => {
      req.user = { sub: SELF, iat: 0, exp: 0 };
      next();
    });
    await app.init();
  });

  beforeEach(() => send.mockReset());
  afterAll(() => app.close());

  const as = (access: UserAccess) =>
    send.mockImplementation(async (pattern: string) =>
      pattern === RolePatterns.getAccess ? access : {},
    );

  it.each<[string, UserAccess, 'get' | 'patch' | 'delete', string, number]>([
    ['USER', USER, 'get', '/users', 403],
    ['USER', USER, 'get', `/users/${SELF}`, 200],
    ['USER', USER, 'get', `/users/${OTHER}`, 403],
    ['USER', USER, 'patch', `/users/${SELF}`, 200],
    ['USER', USER, 'patch', `/users/${OTHER}`, 403],
    ['USER', USER, 'delete', `/users/${OTHER}`, 403],
    ['USER', USER, 'get', '/roles', 403],
    ['ADMIN', ADMIN, 'get', '/users', 200],
    ['ADMIN', ADMIN, 'get', `/users/${OTHER}`, 200],
    ['ADMIN', ADMIN, 'patch', `/users/${OTHER}`, 403],
    ['ADMIN', ADMIN, 'delete', `/users/${OTHER}`, 204],
    ['ADMIN', ADMIN, 'delete', `/users/${SELF}`, 403],
    ['ADMIN', ADMIN, 'delete', `/users/${SELF.toUpperCase()}`, 403],
    ['ADMIN', ADMIN, 'get', '/roles', 403],
    ['SYSTEM', SYSTEM, 'patch', `/users/${OTHER}`, 200],
    ['SYSTEM', SYSTEM, 'delete', `/users/${OTHER}`, 204],
    ['SYSTEM', SYSTEM, 'get', '/roles', 200],
  ])('%s (%j) %s %s: %i', async (_, access, method, path, status) => {
    as(access);
    await request(app.getHttpServer())[method](path).expect(status);
  });

  it('GET /users/me returns the user that owns the token', async () => {
    as(USER);
    await request(app.getHttpServer()).get('/users/me').expect(200);
    expect(send).toHaveBeenLastCalledWith(UserPatterns.findById, {
      id: SELF,
      include_system: false,
    });
  });
});
