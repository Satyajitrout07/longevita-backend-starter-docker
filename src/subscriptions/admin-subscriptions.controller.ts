import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { AdminUpdateSubscriptionDto } from './dto/admin-update-subscription.dto';
import { CreatePlanDto, UpdatePlanDto } from './dto/upsert-plan.dto';
import { SubscriptionsService } from './subscriptions.service';

@ApiTags('Subscriptions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.CLINIC_ADMIN, UserRole.SUPER_ADMIN)
@Controller('admin')
export class AdminSubscriptionsController {
  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  @Post('plans')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add a membership plan' })
  @ApiResponse({ status: 201, description: 'Plan created' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 409, description: 'Plan code already exists' })
  createPlan(@Body() dto: CreatePlanDto) {
    return this.subscriptionsService.createPlan(dto);
  }

  @Patch('plans/:planId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update a membership plan' })
  @ApiResponse({ status: 200, description: 'Plan updated' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Plan not found' })
  updatePlan(
    @Param('planId', ParseUUIDPipe) planId: string,
    @Body() dto: UpdatePlanDto,
  ) {
    return this.subscriptionsService.updatePlan(planId, dto);
  }

  @Patch('subscriptions/:userId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Update a member subscription',
    description: 'Clinic admin or super admin. Members use PATCH /subscriptions/me.',
  })
  @ApiResponse({ status: 200, description: 'Subscription updated' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'User or plan not found' })
  updateSubscription(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: AdminUpdateSubscriptionDto,
  ) {
    return this.subscriptionsService.updateSubscriptionForUser(userId, dto);
  }
}
