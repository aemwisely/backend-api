import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtAuthModule } from '@app/auth';
import { LoggingModule } from '@app/logging';
import { AuthModule } from './modules/auth/auth.module';
import { UserModule } from './modules/user/user.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    LoggingModule.forRoot('api-gateway'),
    JwtAuthModule,
    AuthModule,
    UserModule,
  ],
})
export class AppModule {}
