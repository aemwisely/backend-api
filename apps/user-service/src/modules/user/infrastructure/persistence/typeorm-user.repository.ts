import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AppError, Errors } from '@app/common';
import type { CommonFilter } from '@app/contracts';
import { QueryFailedError, Repository } from 'typeorm';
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

  async create(user: User): Promise<void> {
    try {
      await this.orm.insert({ ...user });
    } catch (error) {
      throw this.translateError(error);
    }
  }

  async queryUserPagination(filter: CommonFilter): Promise<[User[], number]> {
    const [data, count] = await this.findAllWithPagination(filter);

    return [data.map((row) => this.toDomain(row)), count];
  }

  async findById(id: string): Promise<User | null> {
    const row = await this.orm.findOneBy({ id });
    return row && this.toDomain(row);
  }

  async update(id: string, changes: UserChanges): Promise<User | null> {
    // TypeORM rejects an empty update.
    if (Object.keys(changes).length > 0) {
      try {
        await this.orm.update(id, changes);
      } catch (error) {
        throw this.translateError(error);
      }
    }
    return this.findById(id);
  }

  async delete(id: string): Promise<boolean> {
    const { affected } = await this.orm.delete(id);
    return Boolean(affected);
  }

  private async findAllWithPagination(
    filter: CommonFilter,
  ): Promise<[UserOrmEntity[], number]> {
    const { pagination, getOffset, limit } = filter;
    const queryBuilder = this.orm
      .createQueryBuilder('u')
      .orderBy('u.createdAt', 'DESC')
      // Tie-breaker: keeps pages stable when created_at is equal.
      .addOrderBy('u.id', 'DESC');

    if (pagination) {
      queryBuilder.skip(getOffset(filter)).take(limit);
    }

    return queryBuilder.getManyAndCount();
  }

  private toDomain(row: UserOrmEntity): User {
    return new User(row.id, row.email, row.name, row.createdAt);
  }

  private translateError(error: unknown): unknown {
    return error instanceof QueryFailedError &&
      (error.driverError as { code?: string }).code === UNIQUE_VIOLATION
      ? new AppError(Errors.user.emailTaken, 'Email already registered')
      : error;
  }
}
