import { SYSTEM_ROLE_ID } from '@app/common';
import { UserRoleOrmEntity } from '../modules/role/infrastructure/persistence/user-role.orm-entity';
import { CreateUserUseCase } from '../modules/user/application/create-user.use-case';
import { TypeOrmUserRepository } from '../modules/user/infrastructure/persistence/typeorm-user.repository';
import { UserOrmEntity } from '../modules/user/infrastructure/persistence/user.orm-entity';
import dataSource from './data-source';

// Local development accounts (yarn seed). The password is public in this repo,
// so the seed refuses any database that is not on this machine.
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '::1'];
const PASSWORD = 'p@SSw0rd!sHard';
// Fixed by the dynamic-roles migration.
const ADMIN_ROLE_ID = '00000000-0000-7000-8000-000000000002';

const ACCOUNTS = [
  {
    email: 'system@example.com',
    first_name: 'System',
    role_id: SYSTEM_ROLE_ID,
  },
  { email: 'admin@example.com', first_name: 'Admin', role_id: ADMIN_ROLE_ID },
];

const seed = async (): Promise<void> => {
  const host = process.env.DB_HOST ?? '';
  if (!LOCAL_HOSTS.includes(host)) {
    throw new Error(`Seed runs on a local database only, DB_HOST is "${host}"`);
  }

  await dataSource.initialize();
  try {
    await dataSource.transaction(async (manager) => {
      const users = manager.getRepository(UserOrmEntity);
      const createUser = new CreateUserUseCase(
        new TypeOrmUserRepository(users),
      );
      for (const { email, first_name, role_id } of ACCOUNTS) {
        // Registration is public: whoever holds the email already must not gain the role.
        if (await users.existsBy({ email })) {
          console.log(`skipped ${email}: already exists`);
          continue;
        }
        const { id } = await createUser.execute({
          email,
          first_name,
          password: PASSWORD,
        });
        await manager.insert(UserRoleOrmEntity, { user_id: id, role_id });
        console.log(`created ${email}`);
      }
    });
  } finally {
    await dataSource.destroy();
  }
};

seed().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
