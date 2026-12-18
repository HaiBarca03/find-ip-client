import 'reflect-metadata';
import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { AppConfig } from './config/app.config';

function buildConnectSrc(config: AppConfig): string[] {
  const origins = new Set<string>(["'self'"]);
  for (const rawUrl of [config.ipv4ProbeUrl, config.ipv6ProbeUrl]) {
    try {
      origins.add(new URL(rawUrl).origin);
    } catch {
      // Already validated during config bootstrap.
    }
  }
  return Array.from(origins);
}

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);
  const appConfig = configService.get<AppConfig>('app');

  if (!appConfig) {
    throw new Error('AppConfig failed to load');
  }

  if (appConfig.trustProxy) {
    app.set('trust proxy', true);
  }

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'"],
          connectSrc: buildConnectSrc(appConfig),
        },
      },
    }),
  );

  app.enableCors({
    origin: appConfig.allowedOrigins.includes('*') ? true : appConfig.allowedOrigins,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: false },
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();

  await app.listen(appConfig.port);
  Logger.log(`Server listening on http://localhost:${appConfig.port}`, 'Bootstrap');
}

void bootstrap();
