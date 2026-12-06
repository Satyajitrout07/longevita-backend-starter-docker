import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { UsersModule } from '../users/users.module';
import { BiomarkersController } from './biomarkers.controller';
import { BiomarkersService } from './biomarkers.service';

@Module({
  imports: [AuthModule, UsersModule],
  controllers: [BiomarkersController],
  providers: [BiomarkersService],
})
export class BiomarkersModule {}
