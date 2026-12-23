import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { CreateUserDto, UserPatterns, UserResponse } from '@app/contracts';
import { CreateUserUseCase } from '../application/create-user.use-case';
import { GetUserUseCase } from '../application/get-user.use-case';
import { User } from '../domain/user';

@Controller()
export class UserController {
  constructor(
    private readonly createUser: CreateUserUseCase,
    private readonly getUser: GetUserUseCase,
  ) {}

  @MessagePattern(UserPatterns.create)
  async create(@Payload() dto: CreateUserDto): Promise<UserResponse> {
    return this.toResponse(await this.createUser.execute(dto));
  }

  @MessagePattern(UserPatterns.findById)
  async findById(@Payload() id: string): Promise<UserResponse> {
    return this.toResponse(await this.getUser.execute(id));
  }

  private toResponse(user: User): UserResponse {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      createdAt: user.createdAt.toISOString(),
    };
  }
}
