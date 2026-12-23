import { join } from 'node:path';
import { databaseOptions } from '@app/database';
import { DataSource } from 'typeorm';
import { UserOrmEntity } from '../modules/user/infrastructure/persistence/user.orm-entity';

// Used only by the TypeORM CLI (yarn migration:*). The app itself uses DatabaseModule.
export default new DataSource({
  ...databaseOptions((key) => process.env[key]),
  entities: [UserOrmEntity],
  migrations: [join(__dirname, 'migrations/*.js')],
});
