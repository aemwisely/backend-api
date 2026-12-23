import { Module } from '@nestjs/common';
import { AUTH_QUEUE } from '@app/contracts';
import { MessagingModule } from '@app/messaging';
import { AuthController } from './auth.controller';

@Module({
  imports: [MessagingModule.register(AUTH_QUEUE)],
  controllers: [AuthController],
})
export class AuthModule {}
