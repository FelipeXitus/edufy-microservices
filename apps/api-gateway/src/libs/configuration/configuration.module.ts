import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import configuration from '../config/configuration';
import adminConfig from './admin.config';
import authServiceConfig from './auth-service.config';
import coursesServiceConfig from './courses-service.config';
import databaseConfig from './database.config';
import enrollmentsServiceConfig from './enrollments-service.config';
import jwtConfig from './jwt.config';
import rabbitmqConfig from './rabbitmq.config';
import supportServiceConfig from './support-service.config';
import usersServiceConfig from './users-service.config';
import webhookConfig from './webhook.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '.env.local'],
      cache: true,
      expandVariables: true,
      load: [
        configuration,
        jwtConfig,
        adminConfig,
        databaseConfig,
        webhookConfig,
        authServiceConfig,
        coursesServiceConfig,
        enrollmentsServiceConfig,
        rabbitmqConfig,
        supportServiceConfig,
        usersServiceConfig,
      ],
    }),
  ],
})
export class ConfigurationModule {}
