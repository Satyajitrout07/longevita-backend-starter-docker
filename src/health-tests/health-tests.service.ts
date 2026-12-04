import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { BookingStatus, Prisma, UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { HEALTH_CATEGORIES, HEALTH_TESTS } from './health-tests.data';
import { CreateBookingDto } from './dto/create-booking.dto';

@Injectable()
export class HealthTestsService {
  private readonly logger = new Logger(HealthTestsService.name);

  constructor(private readonly prisma: PrismaService) {}

  getCatalog() {
    return {
      categories: HEALTH_CATEGORIES,
      tests: HEALTH_TESTS,
    };
  }

  async createBooking(userId: string, dto: CreateBookingDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, status: true },
    });
    if (!user || user.status !== 'ACTIVE') {
      throw new UnauthorizedException('User account is not active');
    }

    const bookingCode = `book-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const scheduledAt = this.resolveScheduledAt(dto.scheduledAt, dto.preferredDate);

    const bookingRecord = await this.prisma.healthTestBooking.create({
      data: {
        bookingCode,
        userId,
        tests: dto.tests as unknown as Prisma.InputJsonValue,
        collectionMode: dto.collectionMode.trim(),
        preferredDate: dto.preferredDate.trim(),
        scheduledAt,
        placeholderEstimate: dto.placeholderEstimate ?? 0,
        notes: dto.notes?.trim() || null,
        status: BookingStatus.CONFIRMED,
      },
    });

    this.logger.log(
      `Health test booking persisted [${bookingRecord.id} / ${bookingCode}] for user ${userId} (${dto.tests.length} tests)`,
    );

    return {
      success: true,
      message: 'Health test booking scheduled successfully',
      data: bookingRecord,
    };
  }

  async listUserBookings(userId: string, status?: BookingStatus) {
    const bookings = await this.prisma.healthTestBooking.findMany({
      where: {
        userId,
        ...(status && { status }),
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      success: true,
      data: bookings,
    };
  }

  async getBookingById(userId: string, userRole: UserRole, bookingId: string) {
    const booking = await this.prisma.healthTestBooking.findUnique({
      where: { id: bookingId },
    });

    if (!booking) {
      throw new NotFoundException('Health test booking not found');
    }

    if (booking.userId !== userId && userRole === UserRole.MEMBER) {
      throw new ForbiddenException('You cannot access another member booking');
    }

    return {
      success: true,
      data: booking,
    };
  }

  async cancelBooking(userId: string, userRole: UserRole, bookingId: string) {
    const { data: booking } = await this.getBookingById(
      userId,
      userRole,
      bookingId,
    );

    if (booking.status === BookingStatus.COMPLETED) {
      throw new BadRequestException('Completed bookings cannot be cancelled');
    }
    if (booking.status === BookingStatus.CANCELLED) {
      throw new BadRequestException('Booking is already cancelled');
    }

    const updated = await this.prisma.healthTestBooking.update({
      where: { id: bookingId },
      data: { status: BookingStatus.CANCELLED },
    });

    return {
      success: true,
      message: 'Booking cancelled successfully',
      data: updated,
    };
  }

  async listAllBookings(status?: BookingStatus) {
    const bookings = await this.prisma.healthTestBooking.findMany({
      where: status ? { status } : undefined,
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            mobile: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      success: true,
      data: bookings,
    };
  }

  async updateBookingStatus(bookingId: string, status: BookingStatus) {
    const existing = await this.prisma.healthTestBooking.findUnique({
      where: { id: bookingId },
    });
    if (!existing) {
      throw new NotFoundException('Health test booking not found');
    }

    const updated = await this.prisma.healthTestBooking.update({
      where: { id: bookingId },
      data: {
        status,
        completedAt: status === BookingStatus.COMPLETED ? new Date() : null,
      },
    });

    return {
      success: true,
      message: 'Booking status updated successfully',
      data: updated,
    };
  }

  private resolveScheduledAt(
    scheduledAt?: string,
    preferredDate?: string,
  ): Date | null {
    const raw = scheduledAt ?? preferredDate;
    if (!raw) return null;
    const parsed = new Date(raw);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
}
