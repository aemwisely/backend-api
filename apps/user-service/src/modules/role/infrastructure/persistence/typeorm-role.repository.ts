import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AppError, Errors } from '@app/common';
import { IsNull, QueryFailedError, Repository } from 'typeorm';
import { UserOrmEntity } from '../../../user/infrastructure/persistence/user.orm-entity';
import { Role, RoleRepository } from '../../domain/role.repository';
import { PermissionOrmEntity } from './permission.orm-entity';
import { RolePermissionOrmEntity } from './role-permission.orm-entity';
import { RoleOrmEntity } from './role.orm-entity';
import { UserRoleOrmEntity } from './user-role.orm-entity';

const CONSTRAINT_ERRORS: Record<string, string> = {
  pk_roles: Errors.role.nameTaken,
  fk_role_permissions_permission: Errors.role.invalidPermission,
  fk_user_roles_role: Errors.role.notFound,
};

@Injectable()
export class TypeOrmRoleRepository extends RoleRepository {
  constructor(
    @InjectRepository(RoleOrmEntity)
    private readonly orm: Repository<RoleOrmEntity>,
  ) {
    super();
  }

  async findAccess(
    userId: string,
  ): Promise<{ roles: string[]; permissions: string[] } | null> {
    const rows = await this.orm.query<
      { roles: string[]; permissions: string[] }[]
    >(
      `SELECT array_remove(array_agg(DISTINCT ur.role), NULL) AS roles,
              array_remove(array_agg(DISTINCT rp.permission), NULL) AS permissions
         FROM users u
         LEFT JOIN user_roles ur ON ur.user_id = u.id
         LEFT JOIN role_permissions rp ON rp.role = ur.role
        WHERE u.id = $1 AND u.deleted_at IS NULL AND u.is_active
        GROUP BY u.id`,
      [userId],
    );
    return rows[0] ?? null;
  }

  async listPermissions(): Promise<string[]> {
    const rows = await this.orm.manager.find(PermissionOrmEntity, {
      order: { name: 'ASC' },
    });
    return rows.map((row) => row.name);
  }

  async list(): Promise<Role[]> {
    return this.orm.query<Role[]>(
      `SELECT r.name,
              array_remove(array_agg(rp.permission ORDER BY rp.permission), NULL) AS permissions
         FROM roles r
         LEFT JOIN role_permissions rp ON rp.role = r.name
        GROUP BY r.name
        ORDER BY r.name`,
    );
  }

  async create({ name, permissions }: Role): Promise<void> {
    await this.translateErrors(() =>
      this.orm.manager.transaction(async (manager) => {
        await manager.insert(RoleOrmEntity, { name });
        await manager.insert(
          RolePermissionOrmEntity,
          permissions.map((permission) => ({ role: name, permission })),
        );
      }),
    );
  }

  async setPermissions({ name, permissions }: Role): Promise<boolean> {
    return this.translateErrors(() =>
      this.orm.manager.transaction(async (manager) => {
        // The lock makes concurrent replacements run one after the other.
        const role = await manager.findOne(RoleOrmEntity, {
          where: { name },
          lock: { mode: 'pessimistic_write' },
        });
        if (!role) return false;
        await manager.delete(RolePermissionOrmEntity, { role: name });
        await manager.insert(
          RolePermissionOrmEntity,
          permissions.map((permission) => ({ role: name, permission })),
        );
        return true;
      }),
    );
  }

  async exists(name: string): Promise<boolean> {
    return this.orm.existsBy({ name });
  }

  async delete(name: string): Promise<boolean> {
    // Rows of soft-deleted users do not count: the foreign key cascades to them.
    const { affected } = await this.orm
      .createQueryBuilder()
      .delete()
      .where('name = :name', { name })
      .andWhere(
        `NOT EXISTS (SELECT 1 FROM user_roles ur JOIN users u ON u.id = ur.user_id
                      WHERE ur.role = :name AND u.deleted_at IS NULL)`,
      )
      .execute();
    return Boolean(affected);
  }

  async findUserRoles(userId: string): Promise<string[] | null> {
    const { manager } = this.orm;
    if (!(await manager.existsBy(UserOrmEntity, { id: userId }))) return null;
    const rows = await manager.find(UserRoleOrmEntity, {
      where: { user_id: userId },
      order: { role: 'ASC' },
    });
    return rows.map((row) => row.role);
  }

  async setUserRoles(userId: string, roles: string[]): Promise<boolean> {
    return this.translateErrors(() =>
      this.orm.manager.transaction(async (manager) => {
        const user = await manager.findOne(UserOrmEntity, {
          where: { id: userId, deleted_at: IsNull() },
          lock: { mode: 'pessimistic_write' },
        });
        if (!user) return false;
        await manager.delete(UserRoleOrmEntity, { user_id: userId });
        await manager.insert(
          UserRoleOrmEntity,
          roles.map((role) => ({ user_id: userId, role })),
        );
        return true;
      }),
    );
  }

  private async translateErrors<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      const constraint =
        error instanceof QueryFailedError
          ? (error.driverError as { constraint?: string }).constraint
          : undefined;
      const errorCode = constraint && CONSTRAINT_ERRORS[constraint];
      throw errorCode
        ? new AppError(errorCode, `Violates ${constraint}`)
        : error;
    }
  }
}
