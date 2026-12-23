import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { USER_QUEUE } from '@app/contracts';
import { MessagingModule } from '@app/messaging';
import { AccessGuard } from './access.guard';

// Import after JwtAuthModule: global guards run in import order, and this one needs request.user.
@Module({
  imports: [MessagingModule.register(USER_QUEUE)],
  providers: [{ provide: APP_GUARD, useClass: AccessGuard }],
})
export class AccessModule {}
