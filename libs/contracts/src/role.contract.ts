import { ApiProperty, PickType } from '@nestjs/swagger';
import { Errors } from '@app/common';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsString,
  IsUUID,
  Matches,
} from 'class-validator';

// Roles live next to the users, so these patterns go to USER_QUEUE.
export const RolePatterns = {
  getAccess: 'role.get-access',
  listPermissions: 'role.list-permissions',
  list: 'role.list',
  create: 'role.create',
  setPermissions: 'role.set-permissions',
  delete: 'role.delete',
  getUserRoles: 'role.get-user-roles',
  setUserRoles: 'role.set-user-roles',
} as const;

const name = { context: { errorCode: Errors.role.invalidName } };
const permission = { context: { errorCode: Errors.role.invalidPermission } };

export class CreateRoleDto {
  @ApiProperty({ example: 'SUPPORT', pattern: '^[A-Z][A-Z0-9_]{1,49}$' })
  @Matches(/^[A-Z][A-Z0-9_]{1,49}$/, name)
  name: string;

  @ApiProperty({ type: [String], example: ['user:read'] })
  @IsArray(permission)
  @ArrayMaxSize(100, permission)
  @ArrayUnique(permission)
  @IsString({ each: true, ...permission })
  permissions: string[];
}

export class SetRolePermissionsDto extends PickType(CreateRoleDto, [
  'permissions',
]) {}

export class SetUserRolesDto {
  @ApiProperty({ type: [String], example: ['USER', 'ADMIN'] })
  @IsArray(name)
  @ArrayMaxSize(100, name)
  @ArrayUnique(name)
  @IsString({ each: true, ...name })
  roles: string[];
}

export class SetUserRolesMessage extends SetUserRolesDto {
  @IsUUID(undefined, { context: { errorCode: Errors.user.invalidId } })
  user_id: string;
}

export class RoleResponse {
  @ApiProperty()
  name: string;

  @ApiProperty({ type: [String] })
  permissions: string[];
}

export class UserRolesResponse {
  @ApiProperty({ type: [String] })
  roles: string[];
}

export interface UserAccess {
  is_system: boolean;
  permissions: string[];
}
