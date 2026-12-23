import { DynamicModule, Inject, Module, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxyFactory } from '@nestjs/microservices';
import { rmqOptions } from './rmq.options';
import { RpcClient } from './rpc.client';

@Module({})
export class MessagingModule implements OnModuleDestroy {
  constructor(@Inject(RpcClient) private readonly client: RpcClient) {}

  // Gives the importing module an RpcClient bound to one service queue.
  static register(queue: string): DynamicModule {
    return {
      module: MessagingModule,
      providers: [
        {
          provide: RpcClient,
          inject: [ConfigService],
          useFactory: (config: ConfigService) =>
            new RpcClient(
              ClientProxyFactory.create(
                rmqOptions(config.getOrThrow<string>('RABBITMQ_URL'), queue),
              ),
            ),
        },
      ],
      exports: [RpcClient],
    };
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.close();
  }
}
