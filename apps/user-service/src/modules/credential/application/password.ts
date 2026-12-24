import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

// OWASP-recommended scrypt settings: about 32 MB of memory per hash.
const N = 2 ** 15;
const r = 8;
const p = 3;
const KEY_LENGTH = 32;

// Matches no password. Verifying against it costs the same as a real check.
const NO_HASH = `scrypt$${N}$${r}$${p}$$`;

const deriveKey = async (
  password: string,
  salt: Buffer,
  cost: { N: number; r: number; p: number },
): Promise<Buffer> =>
  new Promise((resolve, reject) => {
    scrypt(
      password,
      salt,
      KEY_LENGTH,
      { ...cost, maxmem: 64 * 1024 ** 2 },
      (err, key) => (err ? reject(err) : resolve(key)),
    );
  });

// Stored as scrypt$N$r$p$salt$hash, so the settings can change without breaking old hashes.
export const hashPassword = async (password: string): Promise<string> => {
  const salt = randomBytes(16);
  const hash = await deriveKey(password, salt, { N, r, p });
  return [
    'scrypt',
    N,
    r,
    p,
    salt.toString('base64'),
    hash.toString('base64'),
  ].join('$');
};

/** Without a stored hash the result is false, after the same amount of work. */
export const verifyPassword = async (
  password: string,
  stored: string = NO_HASH,
): Promise<boolean> => {
  const [, cost, blockSize, parallelism, salt, hash] = stored.split('$');
  const expected = Buffer.from(hash, 'base64');
  const actual = await deriveKey(password, Buffer.from(salt, 'base64'), {
    N: Number(cost),
    r: Number(blockSize),
    p: Number(parallelism),
  });
  return expected.length === actual.length && timingSafeEqual(expected, actual);
};
