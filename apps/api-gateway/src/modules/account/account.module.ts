import { Module } from '@nestjs/common';
import { USER_QUEUE } from '@app/contracts';
import { MessagingModule } from '@app/messaging';
import { MeController } from './me.controller';
import { PasswordController } from './password.controller';
import { RegisterController } from './register.controller';

// The caller's own account, under /auth. Accounts of other people are in UserModule.
@Module({
  imports: [MessagingModule.register(USER_QUEUE)],
  controllers: [RegisterController, MeController, PasswordController],
})
export class AccountModule {}
