import { DataSource } from 'typeorm';
import { UserOrmEntity } from './user/infrastructure/persistence/user.orm-entity';
import { userMigrations } from './user/infrastructure/persistence/migrations';

// Used only by the TypeORM CLI (yarn migration:*). The app itself uses DatabaseModule.
const url = process.env.DATABASE_URL;
// Without this, pg silently falls back to localhost:5432, possibly another database.
if (!url) throw new Error('DATABASE_URL is not set');

export default new DataSource({
  type: 'postgres',
  url,
  entities: [UserOrmEntity],
  migrations: userMigrations,
});
