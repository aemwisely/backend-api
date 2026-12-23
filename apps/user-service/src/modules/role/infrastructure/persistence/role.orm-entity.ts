import { Entity, PrimaryColumn } from 'typeorm';

@Entity('roles')
export class RoleOrmEntity {
  @PrimaryColumn({
    type: 'varchar',
    length: 50,
    primaryKeyConstraintName: 'pk_roles',
  })
  name: string;
}
