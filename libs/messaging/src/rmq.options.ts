import { RmqOptions, Transport } from '@nestjs/microservices';

export const RPC_TIMEOUT_MS = 5000;

// Single source for queue settings: client and server must declare a queue identically,
// otherwise RabbitMQ rejects the connection with PRECONDITION_FAILED.
export const rmqOptions = (url: string, queue: string): RmqOptions => ({
  transport: Transport.RMQ,
  options: {
    urls: [url],
    queue,
    // messageTtl: a request the caller already gave up on must not run later.
    queueOptions: { durable: true, messageTtl: RPC_TIMEOUT_MS },
    // ponytail: auto-ack, fine for request/reply. Events need manual ack + dead-letter queue.
  },
});
