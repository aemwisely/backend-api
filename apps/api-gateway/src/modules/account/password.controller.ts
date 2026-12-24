import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import { ApiNoContentResponse, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '@app/auth';
import { ChangePasswordDto, CredentialPatterns } from '@app/contracts';
import { RpcClient } from '@app/messaging';

@ApiTags('auth')
@Controller('auth/password')
export class PasswordController {
  constructor(private readonly users: RpcClient) {}

  /** Ends every other session of the caller. */
  @Post('change')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  async change(
    @Req() { user }: AuthenticatedRequest,
    @Body() dto: ChangePasswordDto,
  ): Promise<void> {
    await this.users.send<void>(CredentialPatterns.changePassword, {
      ...dto,
      user_id: user.sub,
      session_id: user.sid,
    });
  }
}
