import { Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { UserOrmEntity } from '../../../user/infrastructure/persistence/user.orm-entity';
import { RoleOrmEntity } from './role.orm-entity';

@Entity('user_roles')
@Index('ix_user_roles_role', ['role'])
export class UserRoleOrmEntity {
  @PrimaryColumn('uuid', { primaryKeyConstraintName: 'pk_user_roles' })
  user_id: string;

  @PrimaryColumn({
    type: 'varchar',
    length: 50,
    primaryKeyConstraintName: 'pk_user_roles',
  })
  role: string;

  @ManyToOne(() => UserOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'user_id',
    foreignKeyConstraintName: 'fk_user_roles_user',
  })
  user_row?: UserOrmEntity;

  @ManyToOne(() => RoleOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'role', foreignKeyConstraintName: 'fk_user_roles_role' })
  role_row?: RoleOrmEntity;
}
