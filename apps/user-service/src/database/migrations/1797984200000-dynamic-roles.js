/** @typedef {import('typeorm').MigrationInterface} MigrationInterface */
/** @typedef {import('typeorm').QueryRunner} QueryRunner */

// The code knows SYSTEM and USER by these ids: see libs/common/src/access.ts.
const SYSTEM = '00000000-0000-7000-8000-000000000001';
const ADMIN = '00000000-0000-7000-8000-000000000002';
const USER = '00000000-0000-7000-8000-000000000003';

// Roles get an id and an active flag, and permissions belong to a menu.
// Existing roles, their permissions and their users are kept.
/** @implements {MigrationInterface} */
module.exports = class DynamicRoles1797984200000 {
  /** @param {QueryRunner} queryRunner */
  async up(queryRunner) {
    await queryRunner.query(`
      CREATE TABLE "menus" (
        "code" varchar(50) NOT NULL,
        "name" varchar(100) NOT NULL,
        "sort_order" integer NOT NULL DEFAULT 0,
        CONSTRAINT "pk_menus" PRIMARY KEY ("code")
      )
    `);
    await queryRunner.query(
      `INSERT INTO "menus" ("code", "name", "sort_order") VALUES ('user', 'Users', 10), ('role', 'Roles', 20)`,
    );

    // Permission names are <menu>:<action>.
    await queryRunner.query(
      `ALTER TABLE "permissions" ADD "menu" varchar(50)`,
    );
    await queryRunner.query(
      `UPDATE "permissions" SET "menu" = split_part("name", ':', 1)`,
    );
    await queryRunner.query(`
      ALTER TABLE "permissions"
        ALTER COLUMN "menu" SET NOT NULL,
        ADD CONSTRAINT "fk_permissions_menu" FOREIGN KEY ("menu") REFERENCES "menus" ("code") ON DELETE CASCADE
    `);
    await queryRunner.query(
      `INSERT INTO "permissions" ("name", "menu") VALUES ('role:manage', 'role')`,
    );

    await queryRunner.query(
      `ALTER TABLE "roles" ADD "id" uuid, ADD "is_active" boolean NOT NULL DEFAULT true`,
    );
    await queryRunner.query(`
      UPDATE "roles" SET "id" = CASE "name"
        WHEN 'SYSTEM' THEN '${SYSTEM}'::uuid
        WHEN 'ADMIN' THEN '${ADMIN}'::uuid
        WHEN 'USER' THEN '${USER}'::uuid
        ELSE gen_random_uuid()
      END
    `);

    // Dropping "role" also drops the keys and the index that use it.
    for (const table of ['user_roles', 'role_permissions']) {
      await queryRunner.query(`ALTER TABLE "${table}" ADD "role_id" uuid`);
      await queryRunner.query(
        `UPDATE "${table}" t SET "role_id" = r."id" FROM "roles" r WHERE r."name" = t."role"`,
      );
      await queryRunner.query(`ALTER TABLE "${table}" DROP COLUMN "role"`);
    }
    await queryRunner.query(`
      ALTER TABLE "roles"
        DROP CONSTRAINT "pk_roles",
        ADD CONSTRAINT "pk_roles" PRIMARY KEY ("id")
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_roles_name" ON "roles" ("name")`,
    );
    await queryRunner.query(`
      ALTER TABLE "user_roles"
        ADD CONSTRAINT "pk_user_roles" PRIMARY KEY ("user_id", "role_id"),
        ADD CONSTRAINT "fk_user_roles_role" FOREIGN KEY ("role_id") REFERENCES "roles" ("id") ON DELETE CASCADE
    `);
    await queryRunner.query(
      `CREATE INDEX "ix_user_roles_role_id" ON "user_roles" ("role_id")`,
    );
    await queryRunner.query(`
      ALTER TABLE "role_permissions"
        ADD CONSTRAINT "pk_role_permissions" PRIMARY KEY ("role_id", "permission"),
        ADD CONSTRAINT "fk_role_permissions_role" FOREIGN KEY ("role_id") REFERENCES "roles" ("id") ON DELETE CASCADE
    `);
  }

  // The older code has no inactive roles, so an inactive role would give its permissions
  // again. Its permissions are removed instead.
  /** @param {QueryRunner} queryRunner */
  async down(queryRunner) {
    await queryRunner.query(
      `DELETE FROM "role_permissions" WHERE "role_id" IN (SELECT "id" FROM "roles" WHERE NOT "is_active")`,
    );
    // The older code finds the default role by name, and it may have been renamed.
    await queryRunner.query(
      `UPDATE "roles" SET "name" = 'USER' WHERE "id" = '${USER}'`,
    );
    for (const table of ['user_roles', 'role_permissions']) {
      await queryRunner.query(`ALTER TABLE "${table}" ADD "role" varchar(50)`);
      await queryRunner.query(
        `UPDATE "${table}" t SET "role" = r."name" FROM "roles" r WHERE r."id" = t."role_id"`,
      );
      await queryRunner.query(`ALTER TABLE "${table}" DROP COLUMN "role_id"`);
    }
    await queryRunner.query(`DROP INDEX "uq_roles_name"`);
    await queryRunner.query(`
      ALTER TABLE "roles"
        DROP COLUMN "id",
        DROP COLUMN "is_active",
        ADD CONSTRAINT "pk_roles" PRIMARY KEY ("name")
    `);
    await queryRunner.query(`
      ALTER TABLE "user_roles"
        ADD CONSTRAINT "pk_user_roles" PRIMARY KEY ("user_id", "role"),
        ADD CONSTRAINT "fk_user_roles_role" FOREIGN KEY ("role") REFERENCES "roles" ("name") ON DELETE CASCADE
    `);
    await queryRunner.query(
      `CREATE INDEX "ix_user_roles_role" ON "user_roles" ("role")`,
    );
    await queryRunner.query(`
      ALTER TABLE "role_permissions"
        ADD CONSTRAINT "pk_role_permissions" PRIMARY KEY ("role", "permission"),
        ADD CONSTRAINT "fk_role_permissions_role" FOREIGN KEY ("role") REFERENCES "roles" ("name") ON DELETE CASCADE
    `);
    await queryRunner.query(
      `DELETE FROM "permissions" WHERE "name" = 'role:manage'`,
    );
    await queryRunner.query(`ALTER TABLE "permissions" DROP COLUMN "menu"`);
    await queryRunner.query(`DROP TABLE "menus"`);
  }
};
