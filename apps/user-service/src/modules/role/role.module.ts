import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GetAccessUseCase } from './application/get-access.use-case';
import { ManageModulesUseCase } from './application/manage-modules.use-case';
import { ManageRolesUseCase } from './application/manage-roles.use-case';
import { ModuleRepository } from './domain/module.repository';
import { RoleRepository } from './domain/role.repository';
import { ModuleOrmEntity } from './infrastructure/persistence/module.orm-entity';
import { PermissionOrmEntity } from './infrastructure/persistence/permission.orm-entity';
import { RolePermissionOrmEntity } from './infrastructure/persistence/role-permission.orm-entity';
import { RoleOrmEntity } from './infrastructure/persistence/role.orm-entity';
import { TypeOrmModuleRepository } from './infrastructure/persistence/typeorm-module.repository';
import { TypeOrmRoleRepository } from './infrastructure/persistence/typeorm-role.repository';
import { UserRoleOrmEntity } from './infrastructure/persistence/user-role.orm-entity';
import { AccessController } from './presentation/access.controller';
import { ModuleController } from './presentation/module.controller';
import { RoleController } from './presentation/role.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      RoleOrmEntity,
      ModuleOrmEntity,
      PermissionOrmEntity,
      RolePermissionOrmEntity,
      UserRoleOrmEntity,
    ]),
  ],
  controllers: [AccessController, ModuleController, RoleController],
  providers: [
    GetAccessUseCase,
    ManageRolesUseCase,
    ManageModulesUseCase,
    { provide: ModuleRepository, useClass: TypeOrmModuleRepository },
    { provide: RoleRepository, useClass: TypeOrmRoleRepository },
  ],
})
export class RoleModule {}
