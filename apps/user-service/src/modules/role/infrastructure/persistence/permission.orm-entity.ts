import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { ModuleOrmEntity } from './module.orm-entity';

@Entity('permissions')
export class PermissionOrmEntity {
  @PrimaryColumn({
    type: 'varchar',
    length: 50,
    primaryKeyConstraintName: 'pk_permissions',
  })
  name: string;

  @Column({ type: 'varchar', length: 50 })
  module: string;

  @ManyToOne(() => ModuleOrmEntity, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({
    name: 'module',
    foreignKeyConstraintName: 'fk_permissions_module',
  })
  module_row?: ModuleOrmEntity;
}
