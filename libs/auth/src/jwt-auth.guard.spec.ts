import { createHmac, generateKeyPairSync } from 'node:crypto';
import { Controller, Get, INestApplication, Req } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { Errors } from '@app/common';
import type { Server } from 'node:http';
import request from 'supertest';
import { Public } from './jwt-auth.guard';
import type { AuthenticatedRequest } from './jwt-auth.guard';
import { JwtAuthModule } from './jwt-auth.module';
import { jwks, jwtSignOptions, jwtVerifyOptions } from './jwt.options';

const newKeys = () => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'pem' },
  });
  return {
    publicPem: publicKey,
    JWT_PRIVATE_KEY: Buffer.from(privateKey).toString('base64'),
    JWT_PUBLIC_KEY: Buffer.from(publicKey).toString('base64'),
  };
};

@Controller()
class ProbeController {
  @Get('private')
  read(@Req() req: AuthenticatedRequest): string {
    return req.user.sub;
  }

  @Public()
  @Get('public')
  open(): string {
    return 'open';
  }
}

describe('JwtAuthModule', () => {
  const env = newKeys();
  const read = (key: string) => (env as Record<string, string>)[key];
  const signer = new JwtService(jwtSignOptions(read));
  const sign = (options: JwtSignOptions = {}, from = signer) =>
    from.sign({}, { subject: 'user-1', ...options });
  const encode = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');

  // A valid payload under a header that the attacker chooses.
  const forge = (alg: string) =>
    `${encode({ alg, typ: 'JWT' })}.${sign().split('.')[1]}`;

  let app: INestApplication<Server>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [
        // Verifiers get the public key only.
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [() => ({ JWT_PUBLIC_KEY: env.JWT_PUBLIC_KEY })],
        }),
        JwtAuthModule,
      ],
      controllers: [ProbeController],
    }).compile();
    app = module.createNestApplication();
    app.useGlobalFilters({
      catch: (error: { errorCode?: string }, host) =>
        host
          .switchToHttp()
          .getResponse<import('express').Response>()
          .status(401)
          .json(error.errorCode),
    });
    await app.init();
  });

  afterAll(() => app.close());

  it('accepts a signed token and exposes the user id', async () => {
    await request(app.getHttpServer())
      .get('/private')
      .set('authorization', `Bearer ${sign()}`)
      .expect(200, 'user-1');
  });

  it('leaves @Public() endpoints open', async () => {
    await request(app.getHttpServer()).get('/public').expect(200, 'open');
  });

  it.each<[string, () => string]>([
    ['no token', () => ''],
    ['another scheme', () => `Basic ${sign()}`],
    ['garbage', () => 'Bearer abc'],
    ['an expired token', () => `Bearer ${sign({ expiresIn: -1 })}`],
    ['another audience', () => `Bearer ${sign({ audience: 'other' })}`],
    ['another issuer', () => `Bearer ${sign({ issuer: 'other' })}`],
    [
      'another key',
      () =>
        `Bearer ${sign({}, new JwtService(jwtSignOptions((key) => (newKeys() as Record<string, string>)[key])))}`,
    ],
    ['alg none', () => `Bearer ${forge('none')}.`],
    [
      'HS256 signed with the public key',
      () => {
        const body = forge('HS256');
        const mac = createHmac('sha256', env.publicPem).update(body);
        return `Bearer ${body}.${mac.digest('base64url')}`;
      },
    ],
  ])('rejects %s', async (_, header) => {
    await request(app.getHttpServer())
      .get('/private')
      .set('authorization', header())
      .expect(401, JSON.stringify(Errors.auth.invalidToken));
  });

  it('publishes the public key only, with the kid that tokens carry', () => {
    const [key] = jwks(read).keys;
    const header = JSON.parse(
      Buffer.from(sign().split('.')[0], 'base64url').toString(),
    ) as object;

    expect(Object.keys(key).sort()).toEqual(
      ['alg', 'e', 'kid', 'kty', 'n', 'use'].sort(),
    );
    expect(header).toMatchObject({ alg: 'RS256', kid: key.kid });
  });

  it('fails at startup on a missing or malformed key', () => {
    expect(() => jwtVerifyOptions(() => undefined)).toThrow(
      'JWT_PUBLIC_KEY is not set',
    );
    expect(() => jwtSignOptions(() => env.JWT_PUBLIC_KEY)).toThrow(
      'JWT_PRIVATE_KEY must be an RSA PEM key',
    );
  });
});
