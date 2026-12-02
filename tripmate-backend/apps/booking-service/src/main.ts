import { NestFactory } from '@nestjs/core';
import { BookingServiceModule } from './booking-service.module.js';

async function bootstrap() {
  const app = await NestFactory.create(BookingServiceModule);
  await app.listen(process.env.BOOKING_SERVICE_PORT ?? 3003);
}
await bootstrap();
