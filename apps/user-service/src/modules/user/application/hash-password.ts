import { randomBytes, scrypt } from 'node:crypto';

// OWASP-recommended scrypt settings: about 32 MB of memory per hash.
const N = 2 ** 15;
const r = 8;
const p = 3;

// Stored as scrypt$N$r$p$salt$hash, so the settings can change without breaking old hashes.
export const hashPassword = async (password: string): Promise<string> => {
  const salt = randomBytes(16);
  const hash = await new Promise<Buffer>((resolve, reject) => {
    scrypt(
      password,
      salt,
      32,
      { N, r, p, maxmem: 64 * 1024 ** 2 },
      (err, key) => (err ? reject(err) : resolve(key)),
    );
  });
  return [
    'scrypt',
    N,
    r,
    p,
    salt.toString('base64'),
    hash.toString('base64'),
  ].join('$');
};
