import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AppError, DEFAULT_ROLE_ID, Errors, SYSTEM_ROLE_ID } from '@app/common';
import type { CommonFilter } from '@app/contracts';
import {
  IsNull,
  QueryFailedError,
  Repository,
  SelectQueryBuilder,
} from 'typeorm';
import { UserRoleOrmEntity } from '../../../role/infrastructure/persistence/user-role.orm-entity';
import { User, UserChanges } from '../../domain/user';
import { UserRepository } from '../../domain/user.repository';
import { UserOrmEntity } from './user.orm-entity';

const UNIQUE_VIOLATION = '23505';

@Injectable()
export class TypeOrmUserRepository extends UserRepository {
  constructor(
    @InjectRepository(UserOrmEntity)
    private readonly orm: Repository<UserOrmEntity>,
  ) {
    super();
  }

  async create(user: User, passwordHash: string): Promise<void> {
    try {
      await this.orm.manager.transaction(async (manager) => {
        await manager.insert(UserOrmEntity, {
          ...user,
          password: passwordHash,
        });
        await manager.insert(UserRoleOrmEntity, {
          user_id: user.id,
          role_id: DEFAULT_ROLE_ID,
        });
      });
    } catch (error) {
      throw this.translateError(error);
    }
  }

  async queryUserPagination(
    filter: CommonFilter,
    includeSystem: boolean,
  ): Promise<[User[], number]> {
    const [data, count] = await this.findAllWithPagination(
      filter,
      includeSystem,
    );

    return [data.map((row) => this.toDomain(row)), count];
  }

  async findCredentialsByEmail(
    email: string,
  ): Promise<{ user: User; passwordHash: string } | null> {
    const row = await this.orm
      .createQueryBuilder('u')
      .addSelect('u.password')
      .where('u.email = :email', { email })
      .getOne();
    return row && { user: this.toDomain(row), passwordHash: row.password };
  }

  async findById(id: string, includeSystem: boolean): Promise<User | null> {
    const row = await this.visibleUsers(includeSystem)
      .andWhere('u.id = :id', { id })
      .getOne();
    return row && this.toDomain(row);
  }

  async update(id: string, changes: UserChanges): Promise<User | null> {
    // TypeORM rejects an empty update.
    if (Object.keys(changes).length > 0) {
      try {
        await this.orm.update({ id, deleted_at: IsNull() }, changes);
      } catch (error) {
        throw this.translateError(error);
      }
    }
    return this.findById(id, true);
  }

  async delete(id: string): Promise<boolean> {
    const { affected } = await this.orm.softDelete({
      id,
      deleted_at: IsNull(),
    });
    return Boolean(affected);
  }

  private async findAllWithPagination(
    filter: CommonFilter,
    includeSystem: boolean,
  ): Promise<[UserOrmEntity[], number]> {
    const { pagination, getOffset, limit } = filter;
    const queryBuilder = this.visibleUsers(includeSystem)
      .orderBy('u.created_at', 'DESC')
      // Tie-breaker: keeps pages stable when created_at is equal.
      .addOrderBy('u.id', 'DESC');

    if (pagination) {
      queryBuilder.skip(getOffset(filter)).take(limit);
    }

    return queryBuilder.getManyAndCount();
  }

  private visibleUsers(
    includeSystem: boolean,
  ): SelectQueryBuilder<UserOrmEntity> {
    const queryBuilder = this.orm.createQueryBuilder('u');
    return includeSystem
      ? queryBuilder
      : queryBuilder.where(
          'NOT EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = u.id AND ur.role_id = :systemRole)',
          { systemRole: SYSTEM_ROLE_ID },
        );
  }

  private toDomain(row: UserOrmEntity): User {
    return new User(
      row.id,
      row.email,
      row.first_name,
      row.last_name,
      row.is_active,
      row.created_at,
      row.updated_at,
    );
  }

  private translateError(error: unknown): unknown {
    return error instanceof QueryFailedError &&
      (error.driverError as { code?: string }).code === UNIQUE_VIOLATION
      ? new AppError(Errors.user.emailTaken, 'Email already registered')
      : error;
  }
}
