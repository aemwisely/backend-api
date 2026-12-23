/** @typedef {import('typeorm').MigrationInterface} MigrationInterface */
/** @typedef {import('typeorm').QueryRunner} QueryRunner */

/** @implements {MigrationInterface} */
module.exports = class CreateRoles1797984100000 {
  /** @param {QueryRunner} queryRunner */
  async up(queryRunner) {
    await queryRunner.query(`
      CREATE TABLE "permissions" (
        "name" varchar(50) NOT NULL,
        CONSTRAINT "pk_permissions" PRIMARY KEY ("name")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "roles" (
        "name" varchar(50) NOT NULL,
        CONSTRAINT "pk_roles" PRIMARY KEY ("name")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "role_permissions" (
        "role" varchar(50) NOT NULL,
        "permission" varchar(50) NOT NULL,
        CONSTRAINT "pk_role_permissions" PRIMARY KEY ("role", "permission"),
        CONSTRAINT "fk_role_permissions_role" FOREIGN KEY ("role") REFERENCES "roles" ("name") ON DELETE CASCADE,
        CONSTRAINT "fk_role_permissions_permission" FOREIGN KEY ("permission") REFERENCES "permissions" ("name") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "user_roles" (
        "user_id" uuid NOT NULL,
        "role" varchar(50) NOT NULL,
        CONSTRAINT "pk_user_roles" PRIMARY KEY ("user_id", "role"),
        CONSTRAINT "fk_user_roles_user" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE,
        CONSTRAINT "fk_user_roles_role" FOREIGN KEY ("role") REFERENCES "roles" ("name") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "ix_user_roles_role" ON "user_roles" ("role")`,
    );

    await queryRunner.query(
      `INSERT INTO "permissions" ("name") VALUES ('user:read'), ('user:update'), ('user:delete')`,
    );
    // SYSTEM has no permission rows: the code lets it through every check.
    await queryRunner.query(
      `INSERT INTO "roles" ("name") VALUES ('SYSTEM'), ('ADMIN'), ('USER')`,
    );
    await queryRunner.query(
      `INSERT INTO "role_permissions" ("role", "permission") VALUES ('ADMIN', 'user:read'), ('ADMIN', 'user:delete')`,
    );
    await queryRunner.query(
      `INSERT INTO "user_roles" ("user_id", "role") SELECT "id", 'USER' FROM "users"`,
    );

    // is_active was never checked and always false, so every existing user counts as active.
    await queryRunner.query(`UPDATE "users" SET "is_active" = true`);
    await queryRunner.query(
      `ALTER TABLE "users" ALTER COLUMN "is_active" SET DEFAULT true, ALTER COLUMN "is_active" SET NOT NULL`,
    );
  }

  // Role assignments are lost, and is_active values stay as they are.
  /** @param {QueryRunner} queryRunner */
  async down(queryRunner) {
    await queryRunner.query(
      `ALTER TABLE "users" ALTER COLUMN "is_active" DROP NOT NULL, ALTER COLUMN "is_active" SET DEFAULT false`,
    );
    await queryRunner.query(`DROP TABLE "user_roles"`);
    await queryRunner.query(`DROP TABLE "role_permissions"`);
    await queryRunner.query(`DROP TABLE "roles"`);
    await queryRunner.query(`DROP TABLE "permissions"`);
  }
};
