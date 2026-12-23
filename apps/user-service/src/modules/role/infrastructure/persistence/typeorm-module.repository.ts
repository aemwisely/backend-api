import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { ModuleDefinition } from '@app/common';
import { Repository } from 'typeorm';
import { ModuleRepository } from '../../domain/module.repository';
import { ModuleOrmEntity } from './module.orm-entity';

@Injectable()
export class TypeOrmModuleRepository extends ModuleRepository {
  constructor(
    @InjectRepository(ModuleOrmEntity)
    private readonly orm: Repository<ModuleOrmEntity>,
  ) {
    super();
  }

  // Safe when several instances start at the same time.
  async register(modules: readonly ModuleDefinition[]): Promise<void> {
    await this.orm.manager.transaction(async (manager) => {
      for (const { code, name, isCore, permissions } of modules) {
        await manager.query(
          `INSERT INTO modules (code, name, is_enabled) VALUES ($1, $2, $3)
           ON CONFLICT (code) DO UPDATE
             SET name = EXCLUDED.name,
                 is_enabled = modules.is_enabled OR EXCLUDED.is_enabled`,
          [code, name, isCore],
        );
        await manager.query(
          `INSERT INTO permissions (name, module) SELECT unnest($1::varchar[]), $2
           ON CONFLICT (name) DO NOTHING`,
          [permissions, code],
        );
      }
    });
  }

  async listEnabled(): Promise<string[]> {
    const rows = await this.orm.findBy({ is_enabled: true });
    return rows.map((row) => row.code);
  }

  async setEnabled(code: string, enabled: boolean): Promise<void> {
    await this.orm.update({ code }, { is_enabled: enabled });
  }
}
