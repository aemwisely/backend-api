import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AppError, Errors } from '@app/common';
import { EntityManager, IsNull, QueryFailedError, Repository } from 'typeorm';
import { UserOrmEntity } from '../../../user/infrastructure/persistence/user.orm-entity';
import {
  Role,
  RoleChanges,
  RoleRepository,
} from '../../domain/role.repository';
import { RolePermissionOrmEntity } from './role-permission.orm-entity';
import { RoleOrmEntity } from './role.orm-entity';
import { UserRoleOrmEntity } from './user-role.orm-entity';

const CONSTRAINT_ERRORS: Record<string, string> = {
  uq_roles_name: Errors.role.nameTaken,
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
    sessionId: string,
  ): Promise<{ role_ids: string[]; permissions: string[] } | null> {
    const rows = await this.orm.query<
      { role_ids: string[]; permissions: string[] }[]
    >(
      `SELECT array_remove(array_agg(DISTINCT r.id::text), NULL) AS role_ids,
              array_remove(array_agg(DISTINCT rp.permission), NULL) AS permissions
         FROM users u
         LEFT JOIN user_roles ur ON ur.user_id = u.id
         LEFT JOIN roles r ON r.id = ur.role_id AND r.is_active
         LEFT JOIN role_permissions rp ON rp.role_id = r.id
        WHERE u.id = $1 AND u.deleted_at IS NULL AND u.is_active
          AND EXISTS (SELECT 1 FROM sessions s
                       WHERE s.id = $2 AND s.user_id = u.id AND s.expires_at > now())
        GROUP BY u.id`,
      [userId, sessionId],
    );
    return rows[0] ?? null;
  }

  async list(): Promise<Role[]> {
    return this.selectRoles('TRUE', []);
  }

  async findById(id: string): Promise<Role | null> {
    const [role] = await this.selectRoles('r.id = $1', [id]);
    return role ?? null;
  }

  async create({ permissions, ...role }: Role): Promise<void> {
    await this.translateErrors(() =>
      this.orm.manager.transaction(async (manager) => {
        await manager.insert(RoleOrmEntity, role);
        await this.insertPermissions(manager, role.id, permissions);
      }),
    );
  }

  async update(
    id: string,
    { permissions, ...fields }: RoleChanges,
  ): Promise<boolean> {
    return this.translateErrors(() =>
      this.orm.manager.transaction(async (manager) => {
        // The lock makes concurrent replacements run one after the other.
        const role = await manager.findOne(RoleOrmEntity, {
          where: { id },
          lock: { mode: 'pessimistic_write' },
        });
        if (!role) return false;
        // TypeORM rejects an empty update.
        if (Object.values(fields).some((value) => value !== undefined)) {
          await manager.update(RoleOrmEntity, { id }, fields);
        }
        if (permissions) {
          await manager.delete(RolePermissionOrmEntity, { role_id: id });
          await this.insertPermissions(manager, id, permissions);
        }
        return true;
      }),
    );
  }

  async delete(id: string): Promise<boolean> {
    // Rows of soft-deleted users do not count: the foreign key cascades to them.
    const { affected } = await this.orm
      .createQueryBuilder()
      .delete()
      .where('id = :id', { id })
      .andWhere(
        `NOT EXISTS (SELECT 1 FROM user_roles ur JOIN users u ON u.id = ur.user_id
                      WHERE ur.role_id = :id AND u.deleted_at IS NULL)`,
      )
      .execute();
    return Boolean(affected);
  }

  async findUserRoles(userId: string): Promise<Role[] | null> {
    const exists = await this.orm.manager.existsBy(UserOrmEntity, {
      id: userId,
    });
    if (!exists) return null;
    return this.selectRoles(
      'r.id IN (SELECT role_id FROM user_roles WHERE user_id = $1)',
      [userId],
    );
  }

  async setUserRoles(userId: string, roleIds: string[]): Promise<boolean> {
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
          roleIds.map((role_id) => ({ user_id: userId, role_id })),
        );
        return true;
      }),
    );
  }

  // `where` is always a literal from this class; values go through `parameters`.
  private async selectRoles(
    where: string,
    parameters: string[],
  ): Promise<Role[]> {
    return this.orm.query<Role[]>(
      `SELECT r.id, r.name, r.is_active,
              array_remove(array_agg(rp.permission ORDER BY rp.permission), NULL) AS permissions
         FROM roles r
         LEFT JOIN role_permissions rp ON rp.role_id = r.id
        WHERE ${where}
        GROUP BY r.id
        ORDER BY r.name`,
      parameters,
    );
  }

  private async insertPermissions(
    manager: EntityManager,
    role_id: string,
    permissions: string[],
  ): Promise<void> {
    await manager.insert(
      RolePermissionOrmEntity,
      permissions.map((permission) => ({ role_id, permission })),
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
