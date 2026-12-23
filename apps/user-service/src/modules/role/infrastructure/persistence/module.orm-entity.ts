import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('modules')
export class ModuleOrmEntity {
  @PrimaryColumn({
    type: 'varchar',
    length: 50,
    primaryKeyConstraintName: 'pk_modules',
  })
  code: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'boolean', default: false })
  is_enabled: boolean;
}
