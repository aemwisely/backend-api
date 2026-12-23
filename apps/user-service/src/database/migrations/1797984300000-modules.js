/** @typedef {import('typeorm').MigrationInterface} MigrationInterface */
/** @typedef {import('typeorm').QueryRunner} QueryRunner */

// Menus become modules that can be switched on and off. From here on user-service adds
// new modules and permissions when it starts (APP_MODULES), not migrations.
/** @implements {MigrationInterface} */
module.exports = class Modules1797984300000 {
  /** @param {QueryRunner} queryRunner */
  async up(queryRunner) {
    await queryRunner.query(`ALTER TABLE "menus" RENAME TO "modules"`);
    await queryRunner.query(
      `ALTER TABLE "modules" RENAME CONSTRAINT "pk_menus" TO "pk_modules"`,
    );
    // Menu order now comes from the order in APP_MODULES.
    await queryRunner.query(`ALTER TABLE "modules" DROP COLUMN "sort_order"`);
    // Modules that exist already are in use, so they stay on. New ones start off.
    await queryRunner.query(
      `ALTER TABLE "modules" ADD "is_enabled" boolean NOT NULL DEFAULT true`,
    );
    await queryRunner.query(
      `ALTER TABLE "modules" ALTER COLUMN "is_enabled" SET DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "permissions" RENAME COLUMN "menu" TO "module"`,
    );
    await queryRunner.query(
      `ALTER TABLE "permissions" RENAME CONSTRAINT "fk_permissions_menu" TO "fk_permissions_module"`,
    );
  }

  // The older code cannot switch a module off, so modules that are off are removed,
  // together with the permissions that roles have on them.
  /** @param {QueryRunner} queryRunner */
  async down(queryRunner) {
    await queryRunner.query(`DELETE FROM "modules" WHERE NOT "is_enabled"`);
    await queryRunner.query(
      `ALTER TABLE "permissions" RENAME CONSTRAINT "fk_permissions_module" TO "fk_permissions_menu"`,
    );
    await queryRunner.query(
      `ALTER TABLE "permissions" RENAME COLUMN "module" TO "menu"`,
    );
    await queryRunner.query(`ALTER TABLE "modules" DROP COLUMN "is_enabled"`);
    await queryRunner.query(
      `ALTER TABLE "modules" ADD "sort_order" integer NOT NULL DEFAULT 0`,
    );
    await queryRunner.query(
      `ALTER TABLE "modules" RENAME CONSTRAINT "pk_modules" TO "pk_menus"`,
    );
    await queryRunner.query(`ALTER TABLE "modules" RENAME TO "menus"`);
  }
};
