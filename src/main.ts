import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import * as dotenv from 'dotenv';
import { ConfigService } from '@nestjs/config';
import * as archive from '~/lib/pgascores/archivejob.js';

async function bootstrap() {
  dotenv.config();

  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  const config = new DocumentBuilder()
    .setTitle('TourData')
    .setDescription('The TourDat API')
    .setVersion('1.0')
    .addTag('tourdata')
    .build();
  const documentFactory = () => SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, documentFactory);

  // try to archive any unarchived seasons
  if (!configService.get<string>('NO_ARCHIVE')) {
    archive.run(configService);
  } else {
    console.log('Archiving is disabled via NO_ARCHIVE environment variable.');
  }

  // Enables CORS for all origins (*)
  app.enableCors();

  await app.listen(process.env.PORT ?? 3001);
}
await bootstrap();
