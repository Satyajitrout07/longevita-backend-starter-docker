import { Module } from '@nestjs/common';
import { HealthTestsController } from './health-tests.controller';
import { HealthTestsService } from './health-tests.service';

@Module({
  controllers: [HealthTestsController],
  providers: [HealthTestsService],
  exports: [HealthTestsService],
})
export class HealthTestsModule {}
