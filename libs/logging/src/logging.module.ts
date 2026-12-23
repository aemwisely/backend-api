import { DynamicModule, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';

@Module({})
export class LoggingModule {
  static forRoot(service: string): DynamicModule {
    return {
      module: LoggingModule,
      imports: [
        LoggerModule.forRootAsync({
          inject: [ConfigService],
          useFactory: (config: ConfigService) => ({
            pinoHttp: {
              base: { service },
              level: config.get<string>('LOG_LEVEL') ?? 'info',
              redact: [
                'req.headers.authorization',
                'req.headers.cookie',
                'res.headers["set-cookie"]',
                // Database errors carry query values (user data).
                'err.parameters',
                'err.driverError',
                'err.detail',
              ],
              transport:
                config.get<string>('LOG_PRETTY') === 'true'
                  ? { target: 'pino-pretty', options: { singleLine: true } }
                  : undefined,
            },
          }),
        }),
      ],
    };
  }
}
