import { ApiProperty } from '@nestjs/swagger';
import { Errors } from '@app/common';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export const USER_QUEUE = 'user_queue';

export const UserPatterns = {
  create: 'user.create',
  findById: 'user.find-by-id',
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
