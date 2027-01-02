import { randomInt } from 'crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { BookingStatus, HealthTest, Prisma, UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CatalogQueryDto } from './dto/catalog-query.dto';
import { CreateBookingDto } from './dto/create-booking.dto';
import { CreateReportDto } from './dto/create-report.dto';
import { ListBookingsQueryDto } from './dto/list-bookings-query.dto';

const NEXT_STATUS: Record<BookingStatus, BookingStatus[]> = {
  PENDING: [BookingStatus.CONFIRMED, BookingStatus.CANCELLED],
  CONFIRMED: [BookingStatus.COMPLETED, BookingStatus.CANCELLED],
  COMPLETED: [],
  CANCELLED: [],
};

@Injectable()
export class HealthTestsService {
  private readonly logger = new Logger(HealthTestsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getCatalog(query: CatalogQueryDto) {
    const search = query.q?.trim();
    const [categories, tests] = await Promise.all([
      this.prisma.healthTestCategory.findMany({
        where: query.categoryId ? { id: query.categoryId } : undefined,
        orderBy: { sortOrder: 'asc' },
        select: { id: true, name: true, tagline: true },
      }),
      this.prisma.healthTest.findMany({
        where: {
          ...(query.categoryId ? { categoryId: query.categoryId } : {}),
          ...(query.popular === undefined ? {} : { popular: query.popular }),
          ...(search
            ? {
                OR: [
                  { name: { contains: search, mode: 'insensitive' } },
                  { shortDescription: { contains: search, mode: 'insensitive' } },
                ],
              }
            : {}),
        },
        orderBy: [{ popular: 'desc' }, { name: 'asc' }],
      }),
    ]);

    return {
      success: true,
      data: {
        categories,
        tests: tests.map((test) => this.toCatalogTest(test)),
      },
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

    const tests = await this.resolveTests(dto.tests.map((item) => item.id));
    const placeholderEstimate = tests.reduce(
      (sum, test) => sum + test.placeholderPrice,
      0,
    );
    const scheduledAt = this.resolveScheduledAt(dto.scheduledAt, dto.preferredDate);

    const bookingRecord = await this.insertBooking(userId, dto, tests, placeholderEstimate, scheduledAt);

    this.logger.log(
      `Health test booking persisted [${bookingRecord.id} / ${bookingRecord.bookingCode}] for user ${userId} (${tests.length} tests)`,
    );

    return {
      success: true,
      message: 'Health test booking scheduled successfully',
      data: bookingRecord,
    };
  }

  async listUserBookings(userId: string, query: ListBookingsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Prisma.HealthTestBookingWhereInput = {
      userId,
      ...(query.status ? { status: query.status } : {}),
    };

    const [total, bookings] = await this.prisma.$transaction([
      this.prisma.healthTestBooking.count({ where }),
      this.prisma.healthTestBooking.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return this.paged(bookings, page, limit, total);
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
    const { data: booking } = await this.getBookingById(userId, userRole, bookingId);
    this.assertStatusChange(booking.status, BookingStatus.CANCELLED);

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

  async listAllBookings(query: ListBookingsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Prisma.HealthTestBookingWhereInput = query.status
      ? { status: query.status }
      : {};

    const [total, bookings] = await this.prisma.$transaction([
      this.prisma.healthTestBooking.count({ where }),
      this.prisma.healthTestBooking.findMany({
        where,
        include: {
          user: {
            select: { id: true, fullName: true, email: true, mobile: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return this.paged(bookings, page, limit, total);
  }

  async updateBookingStatus(bookingId: string, status: BookingStatus) {
    const existing = await this.prisma.healthTestBooking.findUnique({
      where: { id: bookingId },
    });
    if (!existing) {
      throw new NotFoundException('Health test booking not found');
    }

    this.assertStatusChange(existing.status, status);

    const updated = await this.prisma.healthTestBooking.update({
      where: { id: bookingId },
      data: {
        status,
        ...(status === BookingStatus.COMPLETED ? { completedAt: new Date() } : {}),
      },
    });

    return {
      success: true,
      message: 'Booking status updated successfully',
      data: updated,
    };
  }

  async createReport(userId: string, bookingId: string, dto: CreateReportDto) {
    const booking = await this.prisma.healthTestBooking.findUnique({
      where: { id: bookingId },
      select: { id: true, status: true },
    });
    if (!booking) {
      throw new NotFoundException('Health test booking not found');
    }
    if (booking.status !== BookingStatus.COMPLETED) {
      throw new BadRequestException('Lab reports can only be added to completed bookings');
    }

    const report = await this.prisma.healthTestReport.create({
      data: {
        bookingId,
        title: dto.title.trim(),
        notes: dto.notes?.trim() || null,
        fileUrl: dto.fileUrl.trim(),
        createdBy: userId,
      },
    });

    return {
      success: true,
      message: 'Lab report saved',
      data: report,
    };
  }

  async listReports(userId: string, userRole: UserRole, bookingId: string) {
    await this.getBookingById(userId, userRole, bookingId);
    const reports = await this.prisma.healthTestReport.findMany({
      where: { bookingId },
      orderBy: { createdAt: 'desc' },
    });
    return { success: true, data: reports };
  }

  private async resolveTests(ids: string[]) {
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException('Duplicate test ids');
    }

    const rows = await this.prisma.healthTest.findMany({
      where: { id: { in: ids } },
    });
    const byId = new Map(rows.map((row) => [row.id, row]));
    const missing = ids.filter((id) => !byId.has(id));
    if (missing.length) {
      throw new BadRequestException(`Unknown health test ids: ${missing.join(', ')}`);
    }

    return ids.map((id) => byId.get(id)!);
  }

  private async insertBooking(
    userId: string,
    dto: CreateBookingDto,
    tests: HealthTest[],
    placeholderEstimate: number,
    scheduledAt: Date | null,
  ) {
    const snapshot = tests.map((test) => ({
      id: test.id,
      name: test.name,
      categoryId: test.categoryId,
      placeholderPrice: test.placeholderPrice,
    }));

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await this.prisma.healthTestBooking.create({
          data: {
            bookingCode: `book-${randomInt(100000, 1000000)}-${randomInt(1000, 10000)}`,
            userId,
            tests: snapshot,
            collectionMode: dto.collectionMode.trim(),
            preferredDate: dto.preferredDate.trim(),
            scheduledAt,
            placeholderEstimate,
            notes: dto.notes?.trim() || null,
            status: BookingStatus.CONFIRMED,
          },
        });
      } catch (error) {
        const clash =
          error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
        if (!clash || attempt === 2) {
          if (clash) throw new ConflictException('Could not generate a unique booking code');
          throw error;
        }
      }
    }

    throw new ConflictException('Could not generate a unique booking code');
  }

  private assertStatusChange(from: BookingStatus, to: BookingStatus) {
    if (NEXT_STATUS[from].includes(to)) return;

    if (to === BookingStatus.CANCELLED && from === BookingStatus.COMPLETED) {
      throw new BadRequestException('Completed bookings cannot be cancelled');
    }
    if (from === BookingStatus.CANCELLED && to === BookingStatus.CANCELLED) {
      throw new BadRequestException('Booking is already cancelled');
    }
    throw new BadRequestException(`Cannot change booking status from ${from} to ${to}`);
  }

  private toCatalogTest(test: HealthTest) {
    return {
      id: test.id,
      categoryId: test.categoryId,
      group: test.groupName,
      name: test.name,
      popular: test.popular,
      sampleType: test.sampleType,
      placeholderPrice: test.placeholderPrice,
      shortDescription: test.shortDescription,
      biomarkers: test.biomarkers,
      preparation: test.preparation,
    };
  }

  private paged<T>(data: T, page: number, limit: number, total: number) {
    return {
      success: true as const,
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / limit),
      },
    };
  }

  private resolveScheduledAt(scheduledAt?: string, preferredDate?: string): Date | null {
    const raw = scheduledAt ?? preferredDate;
    if (!raw) return null;
    const parsed = new Date(raw);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
}
