import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CareMessagesController } from './care-messages.controller';
import { CareMessagesService } from './care-messages.service';

@Module({
  imports: [AuthModule],
  controllers: [CareMessagesController],
  providers: [CareMessagesService],
  exports: [CareMessagesService],
})
export class CareMessagesModule {}
