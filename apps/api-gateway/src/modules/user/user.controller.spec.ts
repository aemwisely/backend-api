import { Controller, Get, INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { Public } from '@app/auth';
import type { AuthenticatedRequest } from '@app/auth';
import { ModulePatterns, RolePatterns, UserAccess } from '@app/contracts';
import { RpcClient } from '@app/messaging';
import type { NextFunction, Response } from 'express';
import type { Server } from 'node:http';
import request from 'supertest';
import { AccessGuard, InModule } from '../../common/access/access.guard';
import { HttpErrorFilter } from '../../common/filters/http-error.filter';
import { MeController } from '../account/me.controller';
import { PasswordController } from '../account/password.controller';
import { RegisterController } from '../account/register.controller';
import { ModuleController } from '../role/module.controller';
import { RoleController } from '../role/role.controller';
import { UserRoleController } from '../role/user-role.controller';
import { UserController } from './user.controller';

const SELF = '019b0000-0000-7000-8000-00000000000a';
const SESSION = '019b0000-0000-7000-8000-00000000000c';
const OTHER = '019b0000-0000-7000-8000-00000000000b';

const modules = ['user', 'role'];
const USER: UserAccess = { is_system: false, permissions: [], modules };
const ADMIN: UserAccess = {
  is_system: false,
  permissions: ['user:read', 'user:delete'],
  modules,
};
const SYSTEM: UserAccess = { is_system: true, permissions: [], modules };

@InModule('demo')
@Controller('demo')
class DemoController {
  @Get()
  read(): string {
    return 'demo';
  }

  @Public()
  @Get('public')
  open(): string {
    return 'demo';
  }
}

describe('user and role endpoints', () => {
  const send = jest.fn();
  let app: INestApplication<Server>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [
        MeController,
        PasswordController,
        RegisterController,
        UserController,
        RoleController,
        ModuleController,
        UserRoleController,
        DemoController,
      ],
      providers: [
        { provide: RpcClient, useValue: { send } },
        { provide: APP_GUARD, useClass: AccessGuard },
      ],
    }).compile();
    app = module.createNestApplication({ logger: false });
    app.useGlobalFilters(new HttpErrorFilter());
    // Stands in for JwtAuthGuard, which has its own tests.
    app.use((req: AuthenticatedRequest, _: Response, next: NextFunction) => {
      req.user = { sub: SELF, sid: SESSION, iat: 0, exp: 0 };
      next();
    });
    await app.init();
  });

  beforeEach(() => send.mockReset());
  afterAll(() => app.close());

  const as = (access: UserAccess) =>
    send.mockImplementation(async (pattern: string) =>
      pattern === RolePatterns.getAccess
        ? access
        : pattern === ModulePatterns.listEnabled
          ? access.modules
          : {},
    );

  it.each<
    [
      string,
      UserAccess,
      'get' | 'post' | 'put' | 'patch' | 'delete',
      string,
      number,
    ]
  >([
    ['USER', USER, 'get', '/users', 403],
    ['USER', USER, 'get', '/auth/me', 200],
    ['USER', USER, 'patch', '/auth/me', 200],
    ['USER', USER, 'get', '/auth/me/menus', 200],
    ['USER', USER, 'post', '/auth/password/change', 204],
    ['USER', USER, 'get', `/users/${SELF}`, 403],
    ['USER', USER, 'get', `/users/${OTHER}`, 403],
    ['USER', USER, 'patch', `/users/${SELF}`, 403],
    ['USER', USER, 'patch', `/users/${OTHER}`, 403],
    ['USER', USER, 'delete', `/users/${OTHER}`, 403],
    ['USER', USER, 'get', '/roles', 403],
    ['USER', USER, 'get', '/modules', 403],
    ['USER', USER, 'patch', '/modules/user', 403],
    ['USER', USER, 'get', `/users/${OTHER}/roles`, 403],
    ['USER', USER, 'put', `/users/${SELF}/roles`, 403],
    ['USER', USER, 'post', '/users', 404],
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
    ['SYSTEM', SYSTEM, 'get', '/modules', 200],
    ['SYSTEM', SYSTEM, 'put', `/users/${OTHER}/roles`, 200],
  ])('%s (%j) %s %s: %i', async (_, access, method, path, status) => {
    as(access);
    await request(app.getHttpServer())[method](path).expect(status);
  });

  it('hides a module that is switched off, also from SYSTEM', async () => {
    const http = request(app.getHttpServer());
    for (const path of ['/demo', '/demo/public']) {
      as(SYSTEM);
      await http.get(path).expect(404);
      as({ ...USER, modules: [...modules, 'demo'] });
      await http.get(path).expect(200);
    }
    as({ ...SYSTEM, modules: ['role'] });
    await http.get('/users').expect(404);
  });

  it('asks for the access of the session that the token belongs to', async () => {
    as(USER);
    await request(app.getHttpServer()).get('/auth/me').expect(200);
    expect(send).toHaveBeenCalledWith(RolePatterns.getAccess, {
      user_id: SELF,
      session_id: SESSION,
    });
  });

  it('needs no login to register', async () => {
    send.mockResolvedValue({});
    await request(app.getHttpServer()).post('/auth/register').expect(201);
    expect(send).not.toHaveBeenCalledWith(
      RolePatterns.getAccess,
      expect.anything(),
    );
  });

  it('finds a SYSTEM user only under /auth/me, also when SYSTEM asks', async () => {
    as(SYSTEM);
    const http = request(app.getHttpServer());
    const lastMessage = () => (send.mock.lastCall as [string, object])[1];

    await http.get('/auth/me').expect(200);
    expect(lastMessage()).toEqual({ id: SELF, include_system: true });
    await http.patch('/auth/me').expect(200);
    expect(lastMessage()).toMatchObject({ id: SELF, include_system: true });

    await http.get('/users').expect(200);
    expect(lastMessage()).toMatchObject({ include_system: false });
    for (const id of [SELF, OTHER]) {
      await http.get(`/users/${id}`).expect(200);
      expect(lastMessage()).toEqual({ id, include_system: false });
      await http.patch(`/users/${id}`).expect(200);
      expect(lastMessage()).toMatchObject({ id, include_system: false });
    }
    await http.delete(`/users/${OTHER}`).expect(204);
    expect(lastMessage()).toEqual({ id: OTHER, include_system: false });
  });
});
