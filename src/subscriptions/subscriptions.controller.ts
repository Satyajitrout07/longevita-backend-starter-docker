import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AuthenticatedRequest } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ChangePlanDto } from './dto/change-plan.dto';
import { SubscriptionsService } from './subscriptions.service';

@ApiTags('Subscriptions')
@Controller('subscriptions')
export class SubscriptionsController {
  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  @Get('plans')
  @ApiOperation({
    summary: 'List membership plans',
    description: 'Plans, prices, and features come from the plans table.',
  })
  @ApiResponse({ status: 200, description: 'Plans retrieved' })
  listPlans() {
    return this.subscriptionsService.listPlans();
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get the signed-in member subscription',
    description:
      'planName, status, and renewsAt are the values returned by GET /users/health-summary as plan.name, plan.status, and plan.renewsAt.',
  })
  @ApiResponse({ status: 200, description: 'Subscription retrieved' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  getMySubscription(@Req() req: AuthenticatedRequest) {
    return this.subscriptionsService.getMySubscription(req.user.sub);
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Change or renew the signed-in member plan',
    description:
      'Reads the plan from the plans table. monthly uses price_monthly and renews in one month. annual uses price_annual and renews in one year.',
  })
  @ApiResponse({ status: 200, description: 'Plan changed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Plan not found' })
  changeMyPlan(@Req() req: AuthenticatedRequest, @Body() dto: ChangePlanDto) {
    return this.subscriptionsService.changeMyPlan(
      req.user.sub,
      dto.planCode,
      dto.billingPeriod,
    );
  }

  @Post('cancel')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Cancel the signed-in member subscription',
    description: 'Sets status to CANCELLED and keeps renewsAt.',
  })
  @ApiResponse({ status: 200, description: 'Subscription cancelled' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 409, description: 'Already cancelled' })
  cancelMySubscription(@Req() req: AuthenticatedRequest) {
    return this.subscriptionsService.cancelMySubscription(req.user.sub);
  }
}
