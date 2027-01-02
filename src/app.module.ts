import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Module,
} from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import {
  ThrottlerException,
  ThrottlerGuard,
  ThrottlerModule,
} from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';
import { HealthTestsModule } from './health-tests/health-tests.module';
import { BiomarkersModule } from './biomarkers/biomarkers.module';
import { AppController } from './app.controller';
import { ActionItemsModule } from './action-items/action-items.module';
import { SubscriptionsModule } from './subscriptions/subscriptions.module';
import { AdminModule } from './admin/admin.module';
import { CareMessagesModule } from './care-messages/care-messages.module';
import { NotificationsModule } from './notifications/notifications.module';
import { buildThrottlerOptions, RATE_LIMIT_MESSAGE } from './throttle.config';

@Catch(ThrottlerException)
export class RateLimitExceptionFilter implements ExceptionFilter {
  catch(exception: ThrottlerException, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse();
    response.status(HttpStatus.TOO_MANY_REQUESTS).json(
      HttpException.createBody(
        exception.message || RATE_LIMIT_MESSAGE,
        'Too Many Requests',
        HttpStatus.TOO_MANY_REQUESTS,
      ),
    );
  }
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        buildThrottlerOptions((key) => config.get(key)),
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    HealthTestsModule,
    BiomarkersModule,
    ActionItemsModule,
    SubscriptionsModule,
    AdminModule,
    CareMessagesModule,
    NotificationsModule,
  ],
  controllers: [AppController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_FILTER,
      useClass: RateLimitExceptionFilter,
    },
  ],
})
export class AppModule {}
