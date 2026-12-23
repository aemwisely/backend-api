import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppValidationPipe } from '@app/validation';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { HttpErrorFilter } from './common/filters/http-error.filter';

const bootstrap = async (): Promise<void> => {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  app.useGlobalPipes(new AppValidationPipe({ forbidNonWhitelisted: true }));
  app.useGlobalFilters(new HttpErrorFilter());
  app.enableShutdownHooks();
  await app.listen(app.get(ConfigService).get('PORT') ?? 3000);
};

void bootstrap();
