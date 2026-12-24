import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { uuidv7 } from 'uuidv7';
import { UserOrmEntity } from '../../../user/infrastructure/persistence/user.orm-entity';
import {
  CredentialRepository,
  StoredSession,
} from '../../domain/credential.repository';
import { LoginAttemptOrmEntity } from './login-attempt.orm-entity';
import { SessionOrmEntity } from './session.orm-entity';

const LOGIN_WINDOW = `interval '15 minutes'`;
const SESSION_TTL = `interval '30 days'`;

// Times are compared in SQL, so there is one clock for all instances of the service.
@Injectable()
export class TypeOrmCredentialRepository extends CredentialRepository {
  constructor(
    @InjectRepository(SessionOrmEntity)
    private readonly orm: Repository<SessionOrmEntity>,
  ) {
    super();
  }

  // One statement, so parallel guesses cannot all read the same count.
  async countLoginAttempt(email: string): Promise<number> {
    const [row] = await this.orm.query<{ attempts: number }[]>(
      `INSERT INTO login_attempts AS a (email, attempts, window_started_at)
       VALUES ($1, 1, now())
       ON CONFLICT (email) DO UPDATE SET
         attempts = CASE WHEN a.window_started_at < now() - ${LOGIN_WINDOW}
                         THEN 1 ELSE a.attempts + 1 END,
         window_started_at = CASE WHEN a.window_started_at < now() - ${LOGIN_WINDOW}
                                  THEN now() ELSE a.window_started_at END
       RETURNING attempts`,
      [email],
    );
    return row.attempts;
  }

  async clearLoginAttempts(email: string): Promise<void> {
    await this.orm.manager.delete(LoginAttemptOrmEntity, { email });
    // Rows of emails that never log in would otherwise stay forever.
    await this.orm.query(
      `DELETE FROM login_attempts WHERE email IN (
         SELECT email FROM login_attempts
          WHERE window_started_at < now() - ${LOGIN_WINDOW}
          LIMIT 1000 FOR UPDATE SKIP LOCKED)`,
    );
  }

  async createSession(userId: string, tokenHash: string): Promise<string> {
    const id = uuidv7();
    await this.orm.query(
      `DELETE FROM sessions WHERE user_id = $1 AND expires_at <= now()`,
      [userId],
    );
    await this.orm.query(
      `INSERT INTO sessions (id, user_id, token_hash, expires_at)
       VALUES ($1, $2, $3, now() + ${SESSION_TTL})`,
      [id, userId, tokenHash],
    );
    return id;
  }

  async findSession(tokenHash: string): Promise<StoredSession | null> {
    const [row] = await this.orm.query<StoredSession[]>(
      `SELECT s.id, s.user_id
         FROM sessions s
         JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = $1 AND s.expires_at > now()
          AND u.is_active AND u.deleted_at IS NULL`,
      [tokenHash],
    );
    return row ?? null;
  }

  async deleteSession(tokenHash: string): Promise<void> {
    await this.orm.delete({ token_hash: tokenHash });
  }

  async changePassword(
    userId: string,
    passwordHash: string,
    keepSessionId: string,
  ): Promise<void> {
    await this.orm.manager.transaction(async (manager) => {
      await manager.update(
        UserOrmEntity,
        { id: userId },
        { password: passwordHash },
      );
      await manager.delete(SessionOrmEntity, {
        user_id: userId,
        id: Not(keepSessionId),
      });
    });
  }
}
