import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  ModulePatterns,
  ModuleResponse,
  SetModuleEnabledMessage,
} from '@app/contracts';
import { ManageModulesUseCase } from '../application/manage-modules.use-case';

@Controller()
export class ModuleController {
  constructor(private readonly modules: ManageModulesUseCase) {}

  @MessagePattern(ModulePatterns.listEnabled)
  async listEnabledModules(): Promise<string[]> {
    return this.modules.listEnabled();
  }

  @MessagePattern(ModulePatterns.list)
  async listModules(): Promise<ModuleResponse[]> {
    return this.modules.list();
  }

  @MessagePattern(ModulePatterns.setEnabled)
  async setModuleEnabled(
    @Payload() { code, is_enabled }: SetModuleEnabledMessage,
  ): Promise<ModuleResponse> {
    return this.modules.setEnabled(code, is_enabled);
  }
}
