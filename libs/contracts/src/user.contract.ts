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
  @IsEmail({}, email)
  @MaxLength(254, email)
  email: string;

  @IsString(name)
  @IsNotEmpty(name)
  @MaxLength(100, name)
  name: string;
}

export interface UserResponse {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}
