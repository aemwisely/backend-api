import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

// Also counts emails that nobody has, so that the limit does not reveal who has an account.
@Entity('login_attempts')
@Index('ix_login_attempts_window_started_at', ['window_started_at'])
export class LoginAttemptOrmEntity {
  @PrimaryColumn({
    type: 'varchar',
    length: 255,
    primaryKeyConstraintName: 'pk_login_attempts',
  })
  email: string;

  @Column({ type: 'integer' })
  attempts: number;

  @Column({ type: 'timestamptz' })
  window_started_at: Date;
}
