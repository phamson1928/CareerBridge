import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function setupSwagger(
  app: INestApplication,
  configService: ConfigService,
): void {
  const port = configService.get<number>('PORT', 3000);
  const publicUrl = configService
    .get<string>('BACKEND_PUBLIC_URL')
    ?.replace(/\/$/, '');

  const swaggerConfigBuilder = new DocumentBuilder()
    .setTitle('CareerBridge API')
    .setDescription(
      [
        'REST API documentation for **CareerBridge** — University Internship Management & AI Recruitment Platform.',
        '',
        '### Response Envelope',
        '- **Success**: `{ "success": true, "data": <payload>, "timestamp": "<ISO-8601>" }` (except binary ZIP downloads).',
        '- **Error**: `{ "success": false, "statusCode": <number>, "code": "<ERROR_CODE>", "message": ["..."], "timestamp": "<ISO-8601>", "path": "<url>" }`.',
        '',
        '### Authentication Schemes',
        '- **access-token (Bearer JWT)**: Used by Student, Company, Lecturer, and Admin endpoints (`Authorization: Bearer <token>`).',
        '- **worker-token (API Key)**: Used by the on-premise AI CV Scanner Worker (`X-Worker-Token: <token>` or `Authorization: Bearer <token>`).',
      ].join('\n'),
    )
    .setVersion('1.0.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description:
          'JWT access token returned by POST /api/v1/auth/login or /refresh',
      },
      'access-token',
    )
    .addApiKey(
      {
        type: 'apiKey',
        in: 'header',
        name: 'X-Worker-Token',
        description:
          'API token issued when registering an AI CV Scanner Worker',
      },
      'worker-token',
    )
    .addCookieAuth(
      'refresh_token',
      {
        type: 'apiKey',
        in: 'cookie',
        description:
          'HTTP-only refresh token cookie used by /auth/refresh and /auth/logout',
      },
      'refresh-cookie',
    );

  if (publicUrl) {
    swaggerConfigBuilder.addServer(publicUrl, 'Production Server');
  }
  if (!publicUrl || !publicUrl.includes('localhost')) {
    swaggerConfigBuilder.addServer(
      `http://localhost:${port}`,
      'Local Development',
    );
  }

  const swaggerDocument = SwaggerModule.createDocument(
    app,
    swaggerConfigBuilder.build(),
  );
  SwaggerModule.setup('api/docs', app, swaggerDocument, {
    customSiteTitle: 'CareerBridge API Docs',
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: 'none',
      filter: true,
      displayRequestDuration: true,
      tagsSorter: 'alpha',
    },
  });
}
