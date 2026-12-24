import { ApiProperty, OmitType, PartialType } from '@nestjs/swagger';
import { Errors } from '@app/common';
import {
  IsBoolean,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { CommonFilter } from './common.filter';

export const USER_QUEUE = 'user_queue';

export const UserPatterns = {
  create: 'user.create',
  list: 'user.list',
  findById: 'user.find-by-id',
  update: 'user.update',
  delete: 'user.delete',
  verifyCredentials: 'user.verify-credentials',
} as const;

// `context` tells the validation pipe which error_code a failed field maps to.
const email = { context: { errorCode: Errors.user.invalidEmail } };
const name = { context: { errorCode: Errors.user.invalidName } };
const password = { context: { errorCode: Errors.user.invalidPassword } };

export class CreateUserDto {
  @ApiProperty({ format: 'email', maxLength: 254, example: 'ann@example.com' })
  @IsEmail({}, email)
  @MaxLength(254, email)
  email: string;

  @ApiProperty({ minLength: 1, maxLength: 255, example: 'Ann' })
  @IsString(name)
  @IsNotEmpty(name)
  @MaxLength(255, name)
  first_name: string;

  @ApiProperty({
    type: String,
    required: false,
    nullable: true,
    maxLength: 255,
    example: 'Lee',
  })
  @IsOptional()
  @IsString(name)
  @MaxLength(255, name)
  last_name?: string | null;

  @ApiProperty({ format: 'password', minLength: 8, maxLength: 128 })
  @IsString(password)
  @MinLength(8, password)
  @MaxLength(128, password)
  password: string;
}

// No password here: changing it needs its own flow that checks the current one.
// skipNullProperties: false makes an explicit null fail validation instead of being skipped.
export class UpdateUserDto extends PartialType(
  OmitType(CreateUserDto, ['password']),
  { skipNullProperties: false },
) {
  @ApiProperty({ required: false })
  @ValidateIf((_: unknown, value: unknown) => value !== undefined)
  @IsBoolean()
  is_active?: boolean;
}

// In every message below, include_system says whether a SYSTEM user may be found.
// The gateway sets it, never the client: true only when callers act on their own account.
export class UserIdMessage {
  @IsUUID(undefined, { context: { errorCode: Errors.user.invalidId } })
  id: string;

  @IsBoolean()
  include_system: boolean;
}

export class ListUsersMessage extends CommonFilter {
  @IsBoolean()
  include_system: boolean;
}

export class UpdateUserMessage extends UpdateUserDto {
  @IsUUID(undefined, { context: { errorCode: Errors.user.invalidId } })
  id: string;

  @IsBoolean()
  include_system: boolean;
}

export class UserResponse {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'email' })
  email: string;

  @ApiProperty()
  first_name: string;

  @ApiProperty({ type: String, nullable: true })
  last_name: string | null;

  @ApiProperty()
  is_active: boolean;

  @ApiProperty({ format: 'date-time' })
  created_at: string;

  @ApiProperty({ format: 'date-time' })
  updated_at: string;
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
