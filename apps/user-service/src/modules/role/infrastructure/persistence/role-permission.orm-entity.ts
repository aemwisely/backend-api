import { Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { PermissionOrmEntity } from './permission.orm-entity';
import { RoleOrmEntity } from './role.orm-entity';

@Entity('role_permissions')
export class RolePermissionOrmEntity {
  @PrimaryColumn({
    type: 'varchar',
    length: 50,
    primaryKeyConstraintName: 'pk_role_permissions',
  })
  role: string;

  @PrimaryColumn({
    type: 'varchar',
    length: 50,
    primaryKeyConstraintName: 'pk_role_permissions',
  })
  permission: string;

  @ManyToOne(() => RoleOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'role',
    foreignKeyConstraintName: 'fk_role_permissions_role',
  })
  role_row?: RoleOrmEntity;

  @ManyToOne(() => PermissionOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'permission',
    foreignKeyConstraintName: 'fk_role_permissions_permission',
  })
  permission_row?: PermissionOrmEntity;
}
