import { NestFactory } from '@nestjs/core';
import { ApiGatewayModule } from './api-gateway.module.js';

async function bootstrap() {
  const app = await NestFactory.create(ApiGatewayModule);
  app.enableCors();
  await app.listen(process.env.API_GATEWAY_PORT ?? 3000);
}
await bootstrap();
