import { databaseOptions } from './database.options';

describe('databaseOptions', () => {
  const env: Record<string, string> = {
    DB_HOST: 'localhost',
    DB_PORT: '5433',
    DB_USERNAME: 'app',
    DB_PASSWORD: 'a+b/c=',
    DB_DATABASE: 'idea',
  };

  it('maps variables, keeping the password as is', () => {
    expect(databaseOptions((key) => env[key])).toEqual({
      type: 'postgres',
      host: 'localhost',
      port: 5433,
      username: 'app',
      password: 'a+b/c=',
      database: 'idea',
    });
  });

  it.each(Object.keys(env))('fails when %s is missing', (missing) => {
    expect(() =>
      databaseOptions((key) => (key === missing ? undefined : env[key])),
    ).toThrow(`${missing} is not set`);
  });

  it('rejects an invalid port', () => {
    expect(() =>
      databaseOptions((key) => (key === 'DB_PORT' ? 'abc' : env[key])),
    ).toThrow('DB_PORT must be a port number');
  });
});
