import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity('roles')
@Index('uq_roles_name', ['name'], { unique: true })
export class RoleOrmEntity {
  @PrimaryColumn('uuid', { primaryKeyConstraintName: 'pk_roles' })
  id: string;

  @Column({ type: 'varchar', length: 50 })
  name: string;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;
}
