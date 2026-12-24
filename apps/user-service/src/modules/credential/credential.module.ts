import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserModule } from '../user/user.module';
import { PasswordUseCase } from './application/password.use-case';
import { SessionUseCase } from './application/session.use-case';
import { VerifyCredentialsUseCase } from './application/verify-credentials.use-case';
import { CredentialRepository } from './domain/credential.repository';
import { LoginAttemptOrmEntity } from './infrastructure/persistence/login-attempt.orm-entity';
import { SessionOrmEntity } from './infrastructure/persistence/session.orm-entity';
import { TypeOrmCredentialRepository } from './infrastructure/persistence/typeorm-credential.repository';
import { CredentialController } from './presentation/credential.controller';

// Passwords and sessions of the users: login, logout and password change.
@Module({
  imports: [
    TypeOrmModule.forFeature([SessionOrmEntity, LoginAttemptOrmEntity]),
    UserModule,
  ],
  controllers: [CredentialController],
  providers: [
    VerifyCredentialsUseCase,
    SessionUseCase,
    PasswordUseCase,
    { provide: CredentialRepository, useClass: TypeOrmCredentialRepository },
  ],
})
export class CredentialModule {}
