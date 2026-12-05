
import {
  Controller,
  Get,
  Patch,
  Param,
  Query,
  UseGuards,
  Req,
  ParseUUIDPipe,
  BadRequestException,
} from '@nestjs/common';
import { Request } from 'express';
import {
  ApiBearerAuth,
  ApiTags,
  ApiQuery,
} from '@nestjs/swagger';
import { ActionItemStatus } from '@prisma/client';

import { ActionItemsService } from './action-items.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

interface AuthenticatedRequest extends Request {
  user: {
    sub: string;
  };
}

@ApiTags('Action Items')
@ApiBearerAuth()
@Controller('action-items')
@UseGuards(JwtAuthGuard)
export class ActionItemsController {
  constructor(
    private readonly actionItemsService: ActionItemsService,
  ) {}

  /**
   * Get logged-in user's action items.
   * Optional filter: PENDING, COMPLETED, DISMISSED
   */
  @Get()
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ActionItemStatus,
    description: 'Optional action item status filter',
  })
  async findAll(
    @Req() req: AuthenticatedRequest,
    @Query('status') status?: string,
  ) {
    const allowedStatuses = Object.values(ActionItemStatus);

    if (status && !allowedStatuses.includes(status as ActionItemStatus)) {
      throw new BadRequestException(
        `Invalid status. Allowed values: ${allowedStatuses.join(', ')}`,
      );
    }

    return this.actionItemsService.findAll(
      req.user.sub,
      status as ActionItemStatus | undefined,
    );
  }

  /**
   * Complete a pending action item.
   */
  @Patch(':id/complete')
  async complete(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.actionItemsService.complete(req.user.sub, id);
  }

  /**
   * Dismiss a pending action item.
   */
  @Patch(':id/dismiss')
  async dismiss(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.actionItemsService.dismiss(req.user.sub, id);
  }
}
