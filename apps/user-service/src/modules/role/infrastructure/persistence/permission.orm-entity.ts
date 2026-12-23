import { Entity, PrimaryColumn } from 'typeorm';

@Entity('permissions')
export class PermissionOrmEntity {
  @PrimaryColumn({
    type: 'varchar',
    length: 50,
    primaryKeyConstraintName: 'pk_permissions',
  })
  name: string;
}
