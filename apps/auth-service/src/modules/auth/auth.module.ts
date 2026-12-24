import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { jwtSignOptions } from '@app/auth';
import { USER_QUEUE } from '@app/contracts';
import { MessagingModule } from '@app/messaging';
import { TokenUseCase } from './application/token.use-case';
import { AuthController } from './presentation/auth.controller';

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        jwtSignOptions((key) => config.get<string>(key)),
    }),
    MessagingModule.register(USER_QUEUE),
  ],
  controllers: [AuthController],
  providers: [TokenUseCase],
})
export class AuthModule {}
