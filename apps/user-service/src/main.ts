import { USER_QUEUE } from '@app/contracts';
import { Microservice } from '@app/messaging';
import { AppModule } from './app.module';

const bootstrap = async (): Promise<void> => {
  await Microservice.start(AppModule, USER_QUEUE);
};

void bootstrap();
