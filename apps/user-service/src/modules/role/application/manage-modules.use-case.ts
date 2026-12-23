import { Injectable, OnModuleInit } from '@nestjs/common';
import {
  APP_MODULES,
  AppError,
  Errors,
  ModuleDefinition,
  RESERVED_PERMISSIONS,
} from '@app/common';
import type { ModuleResponse } from '@app/contracts';
import { ModuleRepository } from '../domain/module.repository';

@Injectable()
export class ManageModulesUseCase implements OnModuleInit {
  constructor(private readonly modules: ModuleRepository) {}

  async onModuleInit(): Promise<void> {
    await this.modules.register(APP_MODULES);
  }

  async listEnabled(): Promise<string[]> {
    return this.modules.listEnabled();
  }

  /** Every module, also those switched off, with the permissions that a role can be given. */
  async list(): Promise<ModuleResponse[]> {
    const enabled = await this.modules.listEnabled();
    return APP_MODULES.map((module) =>
      this.toResponse(module, enabled.includes(module.code)),
    );
  }

  async setEnabled(code: string, enabled: boolean): Promise<ModuleResponse> {
    const module = APP_MODULES.find((item) => item.code === code);
    if (!module) {
      throw new AppError(Errors.module.notFound, `Module ${code} not found`);
    }
    if (module.isCore && !enabled) {
      throw new AppError(Errors.module.core, `${code} is always on`);
    }
    await this.modules.setEnabled(code, enabled);
    return this.toResponse(module, enabled);
  }

  private toResponse(
    { code, name, isCore, permissions }: ModuleDefinition,
    is_enabled: boolean,
  ): ModuleResponse {
    return {
      code,
      name,
      is_core: isCore,
      is_enabled,
      permissions: permissions.filter((p) => !RESERVED_PERMISSIONS.includes(p)),
    };
  }
}
