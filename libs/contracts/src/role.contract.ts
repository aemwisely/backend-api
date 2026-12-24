import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Errors } from '@app/common';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';

// Roles live next to the users, so these patterns go to USER_QUEUE.
export const RolePatterns = {
  getAccess: 'role.get-access',
  getUserMenus: 'role.get-user-menus',
  list: 'role.list',
  create: 'role.create',
  update: 'role.update',
  delete: 'role.delete',
  getUserRoles: 'role.get-user-roles',
  setUserRoles: 'role.set-user-roles',
} as const;

export const ModulePatterns = {
  listEnabled: 'module.list-enabled',
  list: 'module.list',
  setEnabled: 'module.set-enabled',
} as const;

const name = { context: { errorCode: Errors.role.invalidName } };
const permission = { context: { errorCode: Errors.role.invalidPermission } };
const roleId = { context: { errorCode: Errors.role.invalidId } };

export class CreateRoleDto {
  @ApiProperty({ minLength: 1, maxLength: 50, example: 'Support' })
  @IsString(name)
  @Matches(/\S/, name)
  @MaxLength(50, name)
  name: string;

  @ApiProperty({ type: [String], example: ['user:read'] })
  @IsArray(permission)
  @ArrayMaxSize(500, permission)
  @ArrayUnique(permission)
  @IsString({ each: true, ...permission })
  permissions: string[];
}

export class UpdateRoleDto extends PartialType(CreateRoleDto, {
  skipNullProperties: false,
}) {
  @ApiProperty({ required: false })
  @ValidateIf((_: unknown, value: unknown) => value !== undefined)
  @IsBoolean()
  is_active?: boolean;
}

export class UpdateRoleMessage extends UpdateRoleDto {
  @IsUUID(undefined, roleId)
  id: string;
}

export class SetUserRolesDto {
  @ApiProperty({ type: [String], format: 'uuid' })
  @IsArray(roleId)
  @ArrayMaxSize(100, roleId)
  @ArrayUnique((id: unknown) => String(id).toLowerCase(), roleId)
  @IsUUID(undefined, { each: true, ...roleId })
  role_ids: string[];
}

export class SetUserRolesMessage extends SetUserRolesDto {
  @IsUUID(undefined, { context: { errorCode: Errors.user.invalidId } })
  user_id: string;
}

export class RoleResponse {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ description: 'An inactive role gives no permissions' })
  is_active: boolean;

  @ApiProperty({ type: [String] })
  permissions: string[];
}

export class MenuResponse {
  @ApiProperty({ example: 'user' })
  code: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ type: [String], example: ['user:read', 'user:delete'] })
  permissions: string[];
}

export class ModuleResponse extends MenuResponse {
  @ApiProperty({ description: 'A core module cannot be switched off' })
  is_core: boolean;

  @ApiProperty()
  is_enabled: boolean;
}

export class SetModuleEnabledDto {
  @ApiProperty()
  @IsBoolean()
  is_enabled: boolean;
}

export class SetModuleEnabledMessage extends SetModuleEnabledDto {
  @IsString()
  code: string;
}

/** Asks for the access of a user, within a session that must still be open. */
export interface AccessQuery {
  user_id: string;
  session_id: string;
}

export interface UserAccess {
  is_system: boolean;
  permissions: string[];
  /** Codes of the modules that are switched on. */
  modules: string[];
}
