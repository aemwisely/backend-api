import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  CommonFilter,
  CreateUserDto,
  LoginDto,
  UpdateUserMessage,
  UserListResponse,
  UserPatterns,
  UserResponse,
} from '@app/contracts';
import { CreateUserUseCase } from '../application/create-user.use-case';
import { DeleteUserUseCase } from '../application/delete-user.use-case';
import { GetUserUseCase } from '../application/get-user.use-case';
import { ListUsersUseCase } from '../application/list-users.use-case';
import { UpdateUserUseCase } from '../application/update-user.use-case';
import { VerifyCredentialsUseCase } from '../application/verify-credentials.use-case';
import { User } from '../domain/user';

@Controller()
export class UserController {
  constructor(
    private readonly createUser: CreateUserUseCase,
    private readonly listUsers: ListUsersUseCase,
    private readonly getUser: GetUserUseCase,
    private readonly updateUser: UpdateUserUseCase,
    private readonly deleteUser: DeleteUserUseCase,
    private readonly verifyCredentials: VerifyCredentialsUseCase,
  ) {}

  @MessagePattern(UserPatterns.create)
  async create(@Payload() dto: CreateUserDto): Promise<UserResponse> {
    return this.toResponse(await this.createUser.execute(dto));
  }

  @MessagePattern(UserPatterns.list)
  async list(@Payload() filter: CommonFilter): Promise<UserListResponse> {
    const { page, limit, getPageCount } = filter;
    const [data, count] = await this.listUsers.execute(filter);
    return {
      result: data.map((user) => this.toResponse(user)),
      count,
      page,
      limit,
      page_count: getPageCount(limit, count),
    };
  }

  @MessagePattern(UserPatterns.findById)
  async findById(@Payload() id: string): Promise<UserResponse> {
    return this.toResponse(await this.getUser.execute(id));
  }

  @MessagePattern(UserPatterns.update)
  async update(@Payload() message: UpdateUserMessage): Promise<UserResponse> {
    const { id, ...changes } = message;
    return this.toResponse(await this.updateUser.execute(id, changes));
  }

  @MessagePattern(UserPatterns.delete)
  async delete(@Payload() id: string): Promise<void> {
    await this.deleteUser.execute(id);
  }

  @MessagePattern(UserPatterns.verifyCredentials)
  async verify(@Payload() dto: LoginDto): Promise<UserResponse> {
    return this.toResponse(
      await this.verifyCredentials.execute(dto.email, dto.password),
    );
  }

  private toResponse(user: User): UserResponse {
    return {
      id: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      is_active: user.is_active,
      created_at: user.created_at.toISOString(),
      updated_at: user.updated_at.toISOString(),
    };
  }
}
