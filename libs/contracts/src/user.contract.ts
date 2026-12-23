import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Errors } from '@app/common';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export const USER_QUEUE = 'user_queue';

export const UserPatterns = {
  create: 'user.create',
  list: 'user.list',
  findById: 'user.find-by-id',
  update: 'user.update',
  delete: 'user.delete',
} as const;

// `context` tells the validation pipe which error_code a failed field maps to.
const email = { context: { errorCode: Errors.user.invalidEmail } };
const name = { context: { errorCode: Errors.user.invalidName } };

export class CreateUserDto {
  @ApiProperty({ format: 'email', maxLength: 254, example: 'ann@example.com' })
  @IsEmail({}, email)
  @MaxLength(254, email)
  email: string;

  @ApiProperty({ minLength: 1, maxLength: 100, example: 'Ann' })
  @IsString(name)
  @IsNotEmpty(name)
  @MaxLength(100, name)
  name: string;
}

// skipNullProperties: false makes an explicit null fail validation instead of being skipped.
export class UpdateUserDto extends PartialType(CreateUserDto, {
  skipNullProperties: false,
}) {}

export class UpdateUserMessage extends UpdateUserDto {
  @IsUUID(undefined, { context: { errorCode: Errors.user.invalidId } })
  id: string;
}

export class UserResponse {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'email' })
  email: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ format: 'date-time' })
  createdAt: string;
}

export class UserListResponse {
  @ApiProperty({ type: [UserResponse] })
  result: UserResponse[];

  @ApiProperty({ type: 'integer' })
  count: number;

  @ApiProperty({ type: 'integer' })
  page: number;

  @ApiProperty({ type: 'integer' })
  limit: number;

  @ApiProperty({ type: 'integer' })
  page_count: number;
}
