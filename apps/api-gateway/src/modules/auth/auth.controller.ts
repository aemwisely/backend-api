import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { jwks, Public } from '@app/auth';
import { AuthPatterns, LoginDto, TokenResponse } from '@app/contracts';
import { RpcClient } from '@app/messaging';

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
  @ApiOkResponse({ type: TokenResponse })
  async login(@Body() dto: LoginDto): Promise<TokenResponse> {
    return this.auth.send(AuthPatterns.login, dto);
  }

  @Get('.well-known/jwks.json')
  @ApiOperation({ summary: 'Public key for other systems to verify tokens' })
  @ApiOkResponse()
  getJwks(): ReturnType<typeof jwks> {
    return this.jwks;
  }
}
