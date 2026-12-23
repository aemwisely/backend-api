import { Type } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppValidationPipe } from '@app/validation';
import { Logger } from 'nestjs-pino';
import { rmqOptions } from './rmq.options';
import { RpcExceptionFilter } from './rpc-exception.filter';

export class Microservice {
  // Same logger, pipes, filters and shutdown behaviour for every queue consumer.
  static async start(module: Type, queue: string): Promise<void> {
    const app = await NestFactory.create(module, { bufferLogs: true });
    app.useLogger(app.get(Logger));
    const url = app.get(ConfigService).getOrThrow<string>('RABBITMQ_URL');
    const service = app.connectMicroservice(rmqOptions(url, queue), {
      deferInitialization: true,
    });
    service.useGlobalPipes(new AppValidationPipe());
    service.useGlobalFilters(new RpcExceptionFilter());
    app.enableShutdownHooks();
    await app.init();
    await app.startAllMicroservices();
  }
}
