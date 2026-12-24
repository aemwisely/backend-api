import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { jwks, Public } from '@app/auth';
import {
  AuthPatterns,
  LoginDto,
  LoginResponse,
  RefreshTokenDto,
  TokenResponse,
} from '@app/contracts';
import { RpcClient } from '@app/messaging';

/** Tokens and sessions. */
@ApiTags('auth')
@Public()
@Controller('auth')
export class AuthController {
  private readonly jwks: ReturnType<typeof jwks>;

  constructor(
    private readonly auth: RpcClient,
    config: ConfigService,
  ) {
    this.jwks = jwks((key) => config.get<string>(key));
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: LoginResponse })
  async login(@Body() dto: LoginDto): Promise<LoginResponse> {
    return this.auth.send(AuthPatterns.login, dto);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: TokenResponse })
  async refresh(@Body() dto: RefreshTokenDto): Promise<TokenResponse> {
    return this.auth.send(AuthPatterns.refresh, dto);
  }

  // Public: an expired access token must not keep anyone from logging out.
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  async logout(@Body() dto: RefreshTokenDto): Promise<void> {
    await this.auth.send<void>(AuthPatterns.logout, dto);
  }

  @Get('.well-known/jwks.json')
  @ApiOperation({ summary: 'Public key for other systems to verify tokens' })
  @ApiOkResponse()
  getJwks(): ReturnType<typeof jwks> {
    return this.jwks;
  }
}
