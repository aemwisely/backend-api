import { ApiProperty } from '@nestjs/swagger';
import { Errors } from '@app/common';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export const AUTH_QUEUE = 'auth_queue';

export const AuthPatterns = {
  login: 'auth.login',
} as const;

const invalid = { context: { errorCode: Errors.auth.invalidLogin } };

export class LoginDto {
  @ApiProperty({ format: 'email', maxLength: 254, example: 'ann@example.com' })
  @IsEmail({}, invalid)
  @MaxLength(254, invalid)
  email: string;

  // No minimum length: the sign-up policy must not lock out older passwords.
  @ApiProperty({ format: 'password', maxLength: 128 })
  @IsString(invalid)
  @IsNotEmpty(invalid)
  @MaxLength(128, invalid)
  password: string;
}

export class TokenResponse {
  @ApiProperty()
  access_token: string;

  @ApiProperty({ example: 'Bearer' })
  token_type: string;

  @ApiProperty({ type: 'integer', description: 'Seconds' })
  expires_in: number;
}
