import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GetAccessUseCase } from './application/get-access.use-case';
import { ManageRolesUseCase } from './application/manage-roles.use-case';
import { RoleRepository } from './domain/role.repository';
import { PermissionOrmEntity } from './infrastructure/persistence/permission.orm-entity';
import { RolePermissionOrmEntity } from './infrastructure/persistence/role-permission.orm-entity';
import { RoleOrmEntity } from './infrastructure/persistence/role.orm-entity';
import { TypeOrmRoleRepository } from './infrastructure/persistence/typeorm-role.repository';
import { UserRoleOrmEntity } from './infrastructure/persistence/user-role.orm-entity';
import { RoleController } from './presentation/role.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      RoleOrmEntity,
      PermissionOrmEntity,
      RolePermissionOrmEntity,
      UserRoleOrmEntity,
    ]),
  ],
  controllers: [RoleController],
  providers: [
    GetAccessUseCase,
    ManageRolesUseCase,
    { provide: RoleRepository, useClass: TypeOrmRoleRepository },
  ],
})
export class RoleModule {}
