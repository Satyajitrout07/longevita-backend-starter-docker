import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ActionItemsService } from './action-items.service';

type AuthenticatedRequest = Request & {
  user: { sub: string; email: string; role: string };
};

@ApiTags('Action Items')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('action-items')
export class ActionItemsController {
  constructor(private readonly actionItemsService: ActionItemsService) {}

  @Get()
  @ApiOperation({
    summary: 'List pending and completed action items for the current user',
  })
  @ApiResponse({ status: 200, description: 'Action items retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  list(@Req() req: AuthenticatedRequest) {
    return this.actionItemsService.list(req.user.sub);
  }

  @Patch(':id/complete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark the current user action item as completed' })
  @ApiResponse({ status: 200, description: 'Action item completed successfully' })
  @ApiResponse({ status: 400, description: 'Invalid action item id' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Action item not found' })
  @ApiResponse({ status: 409, description: 'Action item cannot be completed' })
  complete(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.actionItemsService.complete(req.user.sub, id);
  }

  @Patch(':id/dismiss')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Dismiss the current user action item' })
  @ApiResponse({ status: 200, description: 'Action item dismissed successfully' })
  @ApiResponse({ status: 400, description: 'Invalid action item id' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Action item not found' })
  @ApiResponse({ status: 409, description: 'Action item cannot be dismissed' })
  dismiss(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.actionItemsService.dismiss(req.user.sub, id);
  }
}
