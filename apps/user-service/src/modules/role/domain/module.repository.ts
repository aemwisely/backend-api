import type { ModuleDefinition } from '@app/common';

// Port. An abstract class (not an interface) so it also works as the DI token.
export abstract class ModuleRepository {
  /**
   * Adds the modules and permissions that are missing. A new module starts switched off
   * unless it is core. Never deletes: an older version of the code may still use a row,
   * and roles would lose their permissions on a rollback.
   */
  abstract register(modules: readonly ModuleDefinition[]): Promise<void>;
  /** Codes of the modules that are switched on. */
  abstract listEnabled(): Promise<string[]>;
  abstract setEnabled(code: string, enabled: boolean): Promise<void>;
}
