import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { MenuResponse, RolePatterns } from '@app/contracts';
import type { AccessQuery, UserAccess } from '@app/contracts';
import { GetAccessUseCase } from '../application/get-access.use-case';

@Controller()
export class AccessController {
  constructor(private readonly access: GetAccessUseCase) {}

  @MessagePattern(RolePatterns.getAccess)
  async getAccess(@Payload() query: AccessQuery): Promise<UserAccess> {
    return this.access.execute(query);
  }

  @MessagePattern(RolePatterns.getUserMenus)
  async getUserMenus(@Payload() query: AccessQuery): Promise<MenuResponse[]> {
    return this.access.menus(query);
  }
}
