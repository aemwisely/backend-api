import { DynamicModule, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({})
export class DatabaseModule {
  // Entities come from each feature's TypeOrmModule.forFeature (no globs: they break in bundles).
  // Schema changes go through migrations only.
  static forRoot(): DynamicModule {
    return {
      module: DatabaseModule,
      imports: [
        TypeOrmModule.forRootAsync({
          inject: [ConfigService],
          useFactory: (config: ConfigService) => ({
            type: 'postgres',
            url: config.getOrThrow<string>('DATABASE_URL'),
            autoLoadEntities: true,
            synchronize: false,
            // Fail fast: startup logs are buffered until init ends.
            retryAttempts: 3,
            retryDelay: 1000,
          }),
        }),
      ],
    };
  }
}
