/** @typedef {import('typeorm').MigrationInterface} MigrationInterface */
/** @typedef {import('typeorm').QueryRunner} QueryRunner */

/** @implements {MigrationInterface} */
module.exports = class CreateUsers1797984000000 {
  /** @param {QueryRunner} queryRunner */
  async up(queryRunner) {
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL,
        "created_at" timestamptz default current_timestamp,
        "updated_at" timestamptz default current_timestamp,
        "deleted_at" timestamptz null,
        "email" varchar(255) NOT NULL,
        "first_name" varchar(255) NOT NULL,
        "last_name" varchar(255) NULL,
        "password" varchar(255) NOT NULL,
        "is_active" boolean default false,
        CONSTRAINT "pk_users" PRIMARY KEY ("id")
      )
    `);
    // Partial: the email of a soft-deleted user can be registered again.
    await queryRunner.query(`
      CREATE UNIQUE INDEX "uq_users_email" ON "users" ("email") WHERE "deleted_at" IS NULL
    `);
  }

  /** @param {QueryRunner} queryRunner */
  async down(queryRunner) {
    await queryRunner.query(`DROP TABLE "users"`);
  }
};
