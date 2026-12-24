import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from '@app/database';
import { LoggingModule } from '@app/logging';
import { CredentialModule } from './modules/credential/credential.module';
import { RoleModule } from './modules/role/role.module';
import { UserModule } from './modules/user/user.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    LoggingModule.forRoot('user-service'),
    DatabaseModule.forRoot(),
    UserModule,
    CredentialModule,
    RoleModule,
  ],
})
export class AppModule {}
