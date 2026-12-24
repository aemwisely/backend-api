import { ApiProperty } from '@nestjs/swagger';
import { Errors } from '@app/common';
import {
  IsNotEmpty,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { passwordError } from './user.contract';

// Password hashes and sessions live next to the users, so these patterns go to USER_QUEUE.
export const CredentialPatterns = {
  openSession: 'credential.open-session',
  findSession: 'credential.find-session',
  closeSession: 'credential.close-session',
  changePassword: 'credential.change-password',
} as const;

export interface Session {
  id: string;
  user_id: string;
}

export interface OpenedSession extends Session {
  refresh_token: string;
}

const wrong = { context: { errorCode: Errors.auth.wrongPassword } };

export class ChangePasswordDto {
  @ApiProperty({ format: 'password', maxLength: 128 })
  @IsString(wrong)
  @IsNotEmpty(wrong)
  @MaxLength(128, wrong)
  current_password: string;

  @ApiProperty({ format: 'password', minLength: 8, maxLength: 128 })
  @IsString(passwordError)
  @MinLength(8, passwordError)
  @MaxLength(128, passwordError)
  new_password: string;
}

export class ChangePasswordMessage extends ChangePasswordDto {
  @IsUUID()
  user_id: string;

  /** The session of the caller, the only one that stays open. */
  @IsUUID()
  session_id: string;
}
