import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AppError, Errors } from '@app/common';
import { QueryFailedError, Repository } from 'typeorm';
import { User } from '../../domain/user';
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
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === UNIQUE_VIOLATION
      ) {
        throw new AppError(Errors.user.emailTaken, 'Email already registered');
      }
      throw error;
    }
  }

  async findById(id: string): Promise<User | null> {
    const row = await this.orm.findOneBy({ id });
    return row && new User(row.id, row.email, row.name, row.createdAt);
  }
}
