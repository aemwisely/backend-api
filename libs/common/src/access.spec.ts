import { APP_MODULES, Permissions } from './access';

describe('module registry', () => {
  it('has every permission exactly once, under the module it is named after', () => {
    const registered = APP_MODULES.flatMap(({ code, permissions }) => {
      expect(permissions.every((p) => p.startsWith(`${code}:`))).toBe(true);
      return permissions;
    });

    expect([...registered].sort()).toEqual(Object.values(Permissions).sort());
    expect(new Set(APP_MODULES.map((m) => m.code)).size).toBe(
      APP_MODULES.length,
    );
  });
});
