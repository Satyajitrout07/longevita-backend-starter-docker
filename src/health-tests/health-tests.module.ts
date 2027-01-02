import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { HealthTestsController } from './health-tests.controller';
import { HealthTestsService } from './health-tests.service';

@Module({
  imports: [AuthModule],
  controllers: [HealthTestsController],
  providers: [HealthTestsService],
  exports: [HealthTestsService],
})
export class HealthTestsModule {}
