import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';
import { HealthTestsModule } from './health-tests/health-tests.module';
import { BiomarkersModule } from './biomarkers/biomarkers.module';
import { ActionItemsModule } from './action-items/action-items.module';
import { AppController } from './app.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    UsersModule,
    HealthTestsModule,
    BiomarkersModule,
    ActionItemsModule,
  ],
  controllers: [AppController],
})
export class AppModule {}

