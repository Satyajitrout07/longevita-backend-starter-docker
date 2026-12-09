import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AdminSubscriptionsController } from './admin-subscriptions.controller';
import { SubscriptionsController } from './subscriptions.controller';
import { SubscriptionsService } from './subscriptions.service';

@Module({
  imports: [AuthModule],
  controllers: [SubscriptionsController, AdminSubscriptionsController],
  providers: [SubscriptionsService],
})
export class SubscriptionsModule {}
