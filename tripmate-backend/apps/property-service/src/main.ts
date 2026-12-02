import { NestFactory } from '@nestjs/core';
import { PropertyServiceModule } from './property-service.module.js';

async function bootstrap() {
  const app = await NestFactory.create(PropertyServiceModule);
  await app.listen(process.env.PROPERTY_SERVICE_PORT ?? 3002);
}
await bootstrap();
