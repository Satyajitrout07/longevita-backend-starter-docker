import { Injectable, Logger } from '@nestjs/common';
import { HEALTH_CATEGORIES, HEALTH_TESTS } from './health-tests.data';
import { CreateBookingDto } from './dto/create-booking.dto';

@Injectable()
export class HealthTestsService {
  private readonly logger = new Logger(HealthTestsService.name);

  getCatalog() {
    return {
      categories: HEALTH_CATEGORIES,
      tests: HEALTH_TESTS,
    };
  }

  createBooking(userId: string | null, dto: CreateBookingDto) {
    const bookingId = `book-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const bookingRecord = {
      id: bookingId,
      userId: userId || 'guest',
      tests: dto.tests,
      collectionMode: dto.collectionMode,
      preferredDate: dto.preferredDate,
      placeholderEstimate: dto.placeholderEstimate ?? 0,
      notes: dto.notes ?? '',
      status: 'CONFIRMED',
      createdAt: dto.createdAt ?? new Date().toISOString(),
    };

    this.logger.log(
      `Health test booking created [${bookingId}] for user: ${userId || 'guest'} with ${dto.tests.length} tests`,
    );

    return {
      success: true,
      message: 'Health test booking scheduled successfully',
      data: bookingRecord,
    };
  }
}
