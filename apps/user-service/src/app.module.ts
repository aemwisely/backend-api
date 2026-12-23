import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from '@app/database';
import { LoggingModule } from '@app/logging';
import { UserModule } from './modules/user/user.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    LoggingModule.forRoot('user-service'),
    DatabaseModule.forRoot(),
    UserModule,
  ],
})
export class AppModule {}
