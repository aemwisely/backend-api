import { Module } from '@nestjs/common';
import { USER_QUEUE } from '@app/contracts';
import { MessagingModule } from '@app/messaging';
import { UsersController } from './users.controller';

@Module({
  imports: [MessagingModule.register(USER_QUEUE)],
  controllers: [UsersController],
})
export class UsersModule {}
