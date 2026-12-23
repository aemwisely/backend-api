import { Module } from '@nestjs/common';
import { USER_QUEUE } from '@app/contracts';
import { MessagingModule } from '@app/messaging';
import { UserController } from './user.controller';

@Module({
  imports: [MessagingModule.register(USER_QUEUE)],
  controllers: [UserController],
})
export class UserModule {}
