import { Module } from '@nestjs/common';
import { USER_QUEUE } from '@app/contracts';
import { MessagingModule } from '@app/messaging';
import { ModuleController } from './module.controller';
import { RoleController } from './role.controller';
import { UserRoleController } from './user-role.controller';

@Module({
  imports: [MessagingModule.register(USER_QUEUE)],
  controllers: [RoleController, ModuleController, UserRoleController],
})
export class RoleModule {}
