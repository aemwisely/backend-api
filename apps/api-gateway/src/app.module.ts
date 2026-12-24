import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtAuthModule } from '@app/auth';
import { LoggingModule } from '@app/logging';
import { AccessModule } from './common/access/access.module';
import { AccountModule } from './modules/account/account.module';
import { AuthModule } from './modules/auth/auth.module';
import { RoleModule } from './modules/role/role.module';
import { UserModule } from './modules/user/user.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    LoggingModule.forRoot('api-gateway'),
    JwtAuthModule,
    AccessModule,
    AuthModule,
    AccountModule,
    UserModule,
    RoleModule,
  ],
})
export class AppModule {}
