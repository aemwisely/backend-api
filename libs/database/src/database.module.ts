import { DynamicModule, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { databaseOptions } from './database.options';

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
            ...databaseOptions((key) => config.get<string>(key)),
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
