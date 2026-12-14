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
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { AuthenticatedRequest } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { HealthTestsService } from './health-tests.service';
import { CatalogQueryDto } from './dto/catalog-query.dto';
import { CreateBookingDto } from './dto/create-booking.dto';
import { CreateReportDto } from './dto/create-report.dto';
import { ListBookingsQueryDto } from './dto/list-bookings-query.dto';
import { UpdateBookingStatusDto } from './dto/update-booking-status.dto';

@ApiTags('Health Tests')
@Controller('health-tests')
export class HealthTestsController {
  constructor(private readonly healthTestsService: HealthTestsService) {}

  @Get('catalog')
  @ApiOperation({ summary: 'Get health test categories and tests' })
  @ApiQuery({ name: 'categoryId', required: false })
  @ApiQuery({ name: 'popular', required: false, type: Boolean })
  @ApiQuery({ name: 'q', required: false, description: 'Search test name or description' })
  @ApiResponse({ status: 200, description: 'Catalog retrieved successfully' })
  getCatalog(@Query() query: CatalogQueryDto) {
    return this.healthTestsService.getCatalog(query);
  }

  @Post('bookings')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit and persist a health test booking request' })
  @ApiResponse({ status: 201, description: 'Booking created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  createBooking(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateBookingDto,
  ) {
    return this.healthTestsService.createBooking(req.user.sub, dto);
  }

  @Get('bookings')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List authenticated user health test bookings' })
  @ApiResponse({ status: 200, description: 'Bookings retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  listMyBookings(
    @Req() req: AuthenticatedRequest,
    @Query() query: ListBookingsQueryDto,
  ) {
    return this.healthTestsService.listUserBookings(req.user.sub, query);
  }

  @Get('bookings/admin/all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.DOCTOR, UserRole.CLINIC_ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List all member bookings (Doctor/Admin only)' })
  @ApiResponse({ status: 200, description: 'All bookings retrieved' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  listAllBookings(@Query() query: ListBookingsQueryDto) {
    return this.healthTestsService.listAllBookings(query);
  }

  @Get('bookings/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get a single health test booking by ID' })
  @ApiResponse({ status: 200, description: 'Booking retrieved successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Booking not found' })
  getBookingById(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.healthTestsService.getBookingById(
      req.user.sub,
      req.user.role,
      id,
    );
  }

  @Patch('bookings/:id/cancel')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel an existing health test booking' })
  @ApiResponse({ status: 200, description: 'Booking cancelled successfully' })
  @ApiResponse({ status: 400, description: 'Booking cannot be cancelled' })
  @ApiResponse({ status: 404, description: 'Booking not found' })
  cancelBooking(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.healthTestsService.cancelBooking(
      req.user.sub,
      req.user.role,
      id,
    );
  }

  @Patch('bookings/:id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.DOCTOR, UserRole.CLINIC_ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update booking status (Doctor/Admin only)' })
  @ApiResponse({ status: 200, description: 'Booking status updated' })
  @ApiResponse({ status: 400, description: 'Invalid status transition' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Booking not found' })
  updateBookingStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateBookingStatusDto,
  ) {
    return this.healthTestsService.updateBookingStatus(id, dto.status);
  }

  @Post('bookings/:id/reports')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.DOCTOR, UserRole.CLINIC_ADMIN, UserRole.SUPER_ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register a lab report for a completed booking' })
  @ApiResponse({ status: 201, description: 'Lab report saved' })
  @ApiResponse({ status: 400, description: 'Booking is not completed' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Booking not found' })
  createReport(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateReportDto,
  ) {
    return this.healthTestsService.createReport(req.user.sub, id, dto);
  }

  @Get('bookings/:id/reports')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List lab reports for a booking' })
  @ApiResponse({ status: 200, description: 'Lab reports retrieved' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Booking not found' })
  listReports(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.healthTestsService.listReports(req.user.sub, req.user.role, id);
  }
}
