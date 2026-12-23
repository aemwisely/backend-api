import { join } from 'node:path';
import { databaseOptions } from '@app/database';
import { DataSource } from 'typeorm';
import { ModuleOrmEntity } from '../modules/role/infrastructure/persistence/module.orm-entity';
import { PermissionOrmEntity } from '../modules/role/infrastructure/persistence/permission.orm-entity';
import { RolePermissionOrmEntity } from '../modules/role/infrastructure/persistence/role-permission.orm-entity';
import { RoleOrmEntity } from '../modules/role/infrastructure/persistence/role.orm-entity';
import { UserRoleOrmEntity } from '../modules/role/infrastructure/persistence/user-role.orm-entity';
import { UserOrmEntity } from '../modules/user/infrastructure/persistence/user.orm-entity';

// Used only by the TypeORM CLI (yarn migration:*). The app itself uses DatabaseModule.
export default new DataSource({
  ...databaseOptions((key) => process.env[key]),
  entities: [
    UserOrmEntity,
    RoleOrmEntity,
    ModuleOrmEntity,
    PermissionOrmEntity,
    RolePermissionOrmEntity,
    UserRoleOrmEntity,
  ],
  migrations: [join(__dirname, 'migrations/*.js')],
});
