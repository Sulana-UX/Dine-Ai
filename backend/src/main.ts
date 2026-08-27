import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Required so socket.io-client (Engine.io protocol, EIO=4) connects correctly.
  // Without this NestJS uses the raw `ws` adapter which speaks a different protocol.
  app.useWebSocketAdapter(new IoAdapter(app));

  app.setGlobalPrefix('api/v1');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const allowedOrigins = (
    process.env.FRONTEND_URL ?? 'https://dine-ai-sandy.vercel.app,http://localhost:3000'
  )
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean);

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/$/, '');
      if (
        allowedOrigins.includes(normalized) ||
        allowedOrigins.includes('*') ||
        /^https:\/\/.*\.vercel\.app$/.test(normalized) ||
        /^http:\/\/localhost(:\d+)?$/.test(normalized) ||
        /^http:\/\/127\.0\.0\.1(:\d+)?$/.test(normalized) ||
        /^http:\/\/192\.168\.\d+\.\d+(:\d+)?$/.test(normalized)
      ) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
  });

  const port = process.env.PORT ?? 3001;
  await app.listen(port, '0.0.0.0');
}
bootstrap();
