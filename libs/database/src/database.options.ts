// The single reader of DB_* variables, shared by DatabaseModule and the TypeORM CLI.
// Every key is required: pg would otherwise silently fall back to a local default database.
export const databaseOptions = (read: (key: string) => string | undefined) => {
  const required = (key: string): string => {
    const value = read(key);
    if (!value) throw new Error(`${key} is not set`);
    return value;
  };

  const port = Number(required('DB_PORT'));
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('DB_PORT must be a port number');
  }

  return {
    type: 'postgres' as const,
    host: required('DB_HOST'),
    port,
    username: required('DB_USERNAME'),
    password: required('DB_PASSWORD'),
    database: required('DB_DATABASE'),
  };
};
