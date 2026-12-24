import {
  APP_MODULES,
  DEFAULT_ROLE_ID,
  Errors,
  Permissions,
  SYSTEM_ROLE_ID,
} from '@app/common';
import { ModuleRepository } from '../domain/module.repository';
import { RoleRepository } from '../domain/role.repository';
import { GetAccessUseCase } from './get-access.use-case';
import { ManageModulesUseCase } from './manage-modules.use-case';
import { ManageRolesUseCase } from './manage-roles.use-case';

describe('Role and module use cases', () => {
  const roles = {
    findAccess: jest.fn(),
    list: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    findUserRoles: jest.fn(),
    setUserRoles: jest.fn(),
  } satisfies RoleRepository;
  const modules = {
    register: jest.fn(),
    listEnabled: jest.fn(),
    setEnabled: jest.fn(),
  } satisfies ModuleRepository;
  const manage = new ManageRolesUseCase(roles);
  const manageModules = new ManageModulesUseCase(modules);

  beforeEach(() => {
    jest.resetAllMocks();
    modules.listEnabled.mockResolvedValue(['user', 'role']);
  });

  it('never grants a reserved permission', async () => {
    const permissions = [Permissions.roleManage];
    const invalid = { errorCode: Errors.role.invalidPermission };

    await expect(
      manage.create({ name: 'Evil', permissions }),
    ).rejects.toMatchObject(invalid);
    await expect(
      manage.update(DEFAULT_ROLE_ID, { permissions }),
    ).rejects.toMatchObject(invalid);
    expect(roles.create).not.toHaveBeenCalled();
    expect(roles.update).not.toHaveBeenCalled();
    await expect(manageModules.list()).resolves.toMatchObject([
      { code: 'user', permissions: APP_MODULES[0].permissions },
      { code: 'role', permissions: [] },
    ]);
  });

  it('protects the roles that the code depends on', async () => {
    const builtIn = { errorCode: Errors.role.builtIn };

    await expect(manage.delete(DEFAULT_ROLE_ID)).rejects.toMatchObject(builtIn);
  });

  it('answers as if the SYSTEM role and its users did not exist', async () => {
    const role = (id: string) => ({
      id,
      name: id,
      is_active: true,
      permissions: [],
    });
    const roleMissing = { errorCode: Errors.role.notFound };
    const userMissing = { errorCode: Errors.user.notFound };
    const both = [role(DEFAULT_ROLE_ID), role(SYSTEM_ROLE_ID)];

    roles.list.mockResolvedValue(both);
    await expect(manage.list()).resolves.toEqual([role(DEFAULT_ROLE_ID)]);

    await expect(
      manage.update(SYSTEM_ROLE_ID, { is_active: false }),
    ).rejects.toMatchObject(roleMissing);
    await expect(manage.delete(SYSTEM_ROLE_ID)).rejects.toMatchObject(
      roleMissing,
    );

    roles.findUserRoles.mockResolvedValue(both);
    await expect(manage.getUserRoles('system')).rejects.toMatchObject(
      userMissing,
    );
    await expect(
      manage.setUserRoles('system', [DEFAULT_ROLE_ID]),
    ).rejects.toMatchObject(userMissing);

    roles.findUserRoles.mockResolvedValue([role(DEFAULT_ROLE_ID)]);
    await expect(
      manage.setUserRoles('user', [DEFAULT_ROLE_ID, SYSTEM_ROLE_ID]),
    ).rejects.toMatchObject(roleMissing);
    expect(roles.setUserRoles).not.toHaveBeenCalled();
  });

  it('registers the modules at startup and keeps core modules on', async () => {
    await manageModules.onModuleInit();
    expect(modules.register).toHaveBeenCalledWith(APP_MODULES);

    await expect(manageModules.setEnabled('user', false)).rejects.toMatchObject(
      { errorCode: Errors.module.core },
    );
    await expect(manageModules.setEnabled('nope', true)).rejects.toMatchObject({
      errorCode: Errors.module.notFound,
    });
    expect(modules.setEnabled).not.toHaveBeenCalled();
  });

  it('shows menus of enabled modules on which the user has a permission', async () => {
    const access = new GetAccessUseCase(roles, modules);
    const caller = { user_id: 'id', session_id: 'session' };
    const codes = async () => (await access.menus(caller)).map((m) => m.code);

    roles.findAccess.mockResolvedValue({
      role_ids: ['x'],
      permissions: ['user:read'],
    });
    await expect(access.menus(caller)).resolves.toEqual([
      { code: 'user', name: 'Users', permissions: ['user:read'] },
    ]);
    roles.findAccess.mockResolvedValue({ role_ids: ['x'], permissions: [] });
    await expect(codes()).resolves.toEqual([]);

    roles.findAccess.mockResolvedValue({
      role_ids: [SYSTEM_ROLE_ID],
      permissions: [],
    });
    await expect(codes()).resolves.toEqual(['user', 'role']);
    modules.listEnabled.mockResolvedValue(['role']);
    await expect(codes()).resolves.toEqual(['role']);
  });
});
