import { NestFactory } from '@nestjs/core';
import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });

  // All routes are served under /api, e.g. GET http://localhost:3001/api/health
  app.setGlobalPrefix('api');

  // Allow the Next.js dev server to call this API from the browser.
  app.enableCors({
    origin: process.env.FRONTEND_URL ?? 'http://localhost:3000',
  });

  await app.listen(process.env.PORT ?? 3001);
}
await bootstrap();
