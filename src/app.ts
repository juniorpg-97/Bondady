import 'reflect-metadata';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { validationOptions } from './auth/auth.guards.js';

export function configurarApp(app: INestApplication) {
  const config = app.get(ConfigService);
  const origins = config.getOrThrow<string>('CORS_ORIGINS').split(',').map((origin) => origin.trim());
  app.enableCors({ origin: origins });
  app.useGlobalPipes(new ValidationPipe(validationOptions));

  const swagger = new DocumentBuilder()
    .setTitle('Bondady Pet')
    .setDescription('Catálogo y club de fidelización')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, () => SwaggerModule.createDocument(app, swagger));
}
