/** @typedef {import('typeorm').MigrationInterface} MigrationInterface */
/** @typedef {import('typeorm').QueryRunner} QueryRunner */

// Tokens are stored as SHA-256 hashes only.
/** @implements {MigrationInterface} */
module.exports = class Credentials1798088000000 {
  /** @param {QueryRunner} queryRunner */
  async up(queryRunner) {
    await queryRunner.query(`
      CREATE TABLE "sessions" (
        "id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "token_hash" varchar(64) NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "expires_at" timestamptz NOT NULL,
        CONSTRAINT "pk_sessions" PRIMARY KEY ("id"),
        CONSTRAINT "fk_sessions_user" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_sessions_token_hash" ON "sessions" ("token_hash")`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_sessions_user_id" ON "sessions" ("user_id")`,
    );
    await queryRunner.query(`
      CREATE TABLE "login_attempts" (
        "email" varchar(255) NOT NULL,
        "attempts" integer NOT NULL,
        "window_started_at" timestamptz NOT NULL,
        CONSTRAINT "pk_login_attempts" PRIMARY KEY ("email")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "ix_login_attempts_window_started_at" ON "login_attempts" ("window_started_at")`,
    );
  }

  // Everyone is logged out.
  /** @param {QueryRunner} queryRunner */
  async down(queryRunner) {
    await queryRunner.query(`DROP TABLE "login_attempts"`);
    await queryRunner.query(`DROP TABLE "sessions"`);
  }
};
