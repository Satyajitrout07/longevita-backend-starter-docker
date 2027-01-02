import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { AuthenticatedRequest } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CareMessagesService } from './care-messages.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { ListMessagesQueryDto } from './dto/list-messages-query.dto';

@ApiTags('Care Messages')
@Controller('care-messages')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CareMessagesController {
  constructor(private readonly careMessagesService: CareMessagesService) {}

  @Get()
  @ApiOperation({ summary: 'List care messages for the authenticated member' })
  @ApiResponse({ status: 200, description: 'Messages retrieved' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  listMine(@Req() req: AuthenticatedRequest, @Query() query: ListMessagesQueryDto) {
    return this.careMessagesService.listMine(req.user.sub, query);
  }

  @Patch('read-all')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark all of the member messages as read' })
  @ApiResponse({ status: 200, description: 'Messages marked as read' })
  markAllRead(@Req() req: AuthenticatedRequest) {
    return this.careMessagesService.markAllRead(req.user.sub);
  }

  @Patch(':id/read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark one care message as read' })
  @ApiResponse({ status: 200, description: 'Message marked as read' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Message not found' })
  markRead(@Req() req: AuthenticatedRequest, @Param('id', ParseUUIDPipe) id: string) {
    return this.careMessagesService.markRead(req.user.sub, id);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.DOCTOR, UserRole.CLINIC_ADMIN, UserRole.SUPER_ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Send a care message to a member' })
  @ApiResponse({ status: 201, description: 'Message sent' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  send(@Req() req: AuthenticatedRequest, @Body() dto: CreateMessageDto) {
    return this.careMessagesService.send(req.user.sub, req.user.role, dto);
  }
}
