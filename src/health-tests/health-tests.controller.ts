import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Request } from 'express';
import { HealthTestsService } from './health-tests.service';
import { CreateBookingDto } from './dto/create-booking.dto';

type OptionalAuthRequest = Request & {
  user?: { sub: string; email: string; role: string };
};

@ApiTags('Health Tests')
@Controller('health-tests')
export class HealthTestsController {
  constructor(private readonly healthTestsService: HealthTestsService) {}

  @Get('catalog')
  @ApiOperation({ summary: 'Get full health testing catalog categories and tests' })
  @ApiResponse({ status: 200, description: 'Catalog retrieved successfully' })
  getCatalog() {
    return this.healthTestsService.getCatalog();
  }

  @Post('bookings')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit a health test booking request' })
  @ApiResponse({ status: 201, description: 'Booking created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  createBooking(
    @Req() req: OptionalAuthRequest,
    @Body() dto: CreateBookingDto,
  ) {
    const userId = req.user?.sub ?? null;
    return this.healthTestsService.createBooking(userId, dto);
  }
}
