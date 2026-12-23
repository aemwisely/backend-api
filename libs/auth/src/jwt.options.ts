import {
  createHash,
  createPrivateKey,
  createPublicKey,
  KeyObject,
} from 'node:crypto';
import type { JwtModuleOptions } from '@nestjs/jwt';

export const ACCESS_TOKEN_TTL_SECONDS = 60 * 60;

// Part of the public contract: other repositories check the same three values.
const ALGORITHM = 'RS256';
const ISSUER = 'auth-service';
const AUDIENCE = 'idea';

type ReadEnv = (key: string) => string | undefined;

// Keys are PEM files encoded as one line of base64. Errors name the variable, never its value.
const readKey = (
  read: ReadEnv,
  name: string,
  parse: (pem: Buffer) => KeyObject,
): KeyObject => {
  const value = read(name);
  if (!value) throw new Error(`${name} is not set`);
  let key: KeyObject | undefined;
  try {
    key = parse(Buffer.from(value, 'base64'));
  } catch {
    // Reported below, without the parser's message.
  }
  if (key?.asymmetricKeyType !== 'rsa') {
    throw new Error(`${name} must be an RSA PEM key encoded as base64`);
  }
  return key;
};

// The published form of the public key. The kid is its RFC 7638 thumbprint.
const toJwk = (publicKey: KeyObject) => {
  const { e, kty, n } = publicKey.export({ format: 'jwk' });
  const kid = createHash('sha256')
    .update(JSON.stringify({ e, kty, n }))
    .digest('base64url');
  return { kty, n, e, kid, alg: ALGORITHM, use: 'sig' };
};

const readPublicKey = (read: ReadEnv): KeyObject =>
  readKey(read, 'JWT_PUBLIC_KEY', createPublicKey);

/** For auth-service only: the one place that holds the private key. */
export const jwtSignOptions = (read: ReadEnv): JwtModuleOptions => {
  const privateKey = readKey(read, 'JWT_PRIVATE_KEY', createPrivateKey);
  return {
    privateKey,
    signOptions: {
      algorithm: ALGORITHM,
      issuer: ISSUER,
      audience: AUDIENCE,
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
      keyid: toJwk(createPublicKey(privateKey)).kid,
    },
  };
};

/** For every app that accepts tokens. */
export const jwtVerifyOptions = (read: ReadEnv): JwtModuleOptions => ({
  publicKey: readPublicKey(read),
  verifyOptions: {
    algorithms: [ALGORITHM],
    issuer: ISSUER,
    audience: AUDIENCE,
  },
});

/** JSON Web Key Set, so other repositories can fetch the public key over HTTP. */
export const jwks = (read: ReadEnv) => ({ keys: [toJwk(readPublicKey(read))] });
