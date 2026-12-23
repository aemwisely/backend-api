import { Module } from '@nestjs/common';
import { USER_QUEUE } from '@app/contracts';
import { MessagingModule } from '@app/messaging';
import { RoleController } from './role.controller';

@Module({
  imports: [MessagingModule.register(USER_QUEUE)],
  controllers: [RoleController],
})
export class RoleModule {}
