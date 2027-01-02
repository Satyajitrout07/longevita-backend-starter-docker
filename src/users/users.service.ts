
import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import {
  ActionItemStatus,
  BiomarkerReading,
  BiomarkerType,
  BookingStatus,
  PlanStatus,
} from '@prisma/client';

import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { bmiForWeight } from '../biomarkers/bmi.util';
import { daysRemainingUntil } from '../action-items/days-remaining.util';
import { UpdateUserProfileDto } from './dto/update-user-profile.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  // Safe user fields. Never return passwordHash.
  private readonly safeUserSelect = {
    id: true,
    fullName: true,
    email: true,
    mobile: true,
    dateOfBirth: true,
    gender: true,
    heightCm: true,
    profileImage: true,
    role: true,
    status: true,
    emailVerifiedAt: true,
    createdAt: true,
    updatedAt: true,
  } as const;

  // Get logged-in user's profile
  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: this.safeUserSelect,
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.status !== 'ACTIVE') {
      throw new UnauthorizedException('Account is not active');
    }

    return {
      success: true,
      data: user,
    };
  }

  // Update logged-in user's profile
  async updateProfile(userId: string, dto: UpdateUserProfileDto) {
    // Verify user exists and is active
    await this.getProfile(userId);

    const updateData = {
      ...(dto.fullName !== undefined && {
        fullName: dto.fullName.trim(),
      }),

      ...(dto.mobile !== undefined && {
        mobile: dto.mobile,
      }),

      ...(dto.dateOfBirth !== undefined && {
        dateOfBirth: new Date(dto.dateOfBirth),
      }),

      ...(dto.gender !== undefined && {
        gender: dto.gender,
      }),

      ...(dto.heightCm !== undefined && {
        heightCm: dto.heightCm,
      }),

      ...(dto.profileImage !== undefined && {
        profileImage: dto.profileImage,
      }),
    };

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: this.safeUserSelect,
    });

    return {
      success: true,
      message: 'Profile updated successfully',
      data: updatedUser,
    };
  }

  // Get health dashboard summary aggregated from PostgreSQL
  async getHealthSummary(userId: string) {
    const { data: user } = await this.getProfile(userId);
    const now = new Date();

    const profileComplete = Boolean(
      user.fullName &&
        user.email &&
        user.mobile &&
        user.dateOfBirth &&
        user.gender &&
        user.heightCm,
    );

    const [
      metricsRecorded,
      latestMarkers,
      nextAppointment,
      lastCompletedBooking,
      subscription,
      unreadMessages,
      actionItems,
    ] = await Promise.all([
      // Total biomarker readings
      this.prisma.biomarkerReading.count({
        where: { userId },
      }),

      // Latest reading for each biomarker type
      this.prisma.biomarkerReading.findMany({
        where: { userId },
        orderBy: { recordedAt: 'desc' },
        distinct: ['type'],
      }),

      // Upcoming appointment
      this.prisma.healthTestBooking.findFirst({
        where: {
          userId,
          status: {
            in: [BookingStatus.CONFIRMED, BookingStatus.PENDING],
          },
          OR: [
            { scheduledAt: { gte: now } },
            { scheduledAt: null },
          ],
        },
        orderBy: [
          { scheduledAt: 'asc' },
          { createdAt: 'desc' },
        ],
      }),

      // Last completed booking
      this.prisma.healthTestBooking.findFirst({
        where: {
          userId,
          status: BookingStatus.COMPLETED,
        },
        orderBy: {
          completedAt: 'desc',
        },
      }),

      // User subscription
      this.prisma.userSubscription.findUnique({
        where: { userId },
      }),

      // Unread messages
      this.prisma.careMessage.count({
        where: {
          userId,
          isRead: false,
        },
      }),

      // Pending action items
      this.prisma.userActionItem.findMany({
        where: {
          userId,
          status: ActionItemStatus.PENDING,
        },
        orderBy: [
          { dueDate: 'asc' },
          { createdAt: 'asc' },
        ],
      }),
    ]);

    // Create biomarker lookup map
    const markerMap = new Map<BiomarkerType, BiomarkerReading>(
      latestMarkers.map((marker) => [marker.type, marker]),
    );

    // Latest biomarker date
    const mostRecentMarkerDate =
      latestMarkers[0]?.recordedAt ?? null;

    // Latest weight reading
    const latestWeight = markerMap.get(BiomarkerType.WEIGHT);

    // Calculate BMI from latest weight and user's height
    const bmi = latestWeight
      ? bmiForWeight(latestWeight.value, user.heightCm)
      : {
          bmi: null,
          bmiCategory: null,
        };

    // Last checkup date
    const lastCheckup = this.pickLatestDate(
      lastCompletedBooking?.completedAt ?? null,
      mostRecentMarkerDate,
    );

    // Calculate health score
    const healthScore = this.computeHealthScore(
      profileComplete,
      latestMarkers,
    );

    // Format pending action items
    const nextSteps = actionItems.map((item) => ({
      id: item.id,
      key: item.key,
      title: item.title,
      description: item.description,
      dueDate: item.dueDate,
      daysRemaining: daysRemainingUntil(
        item.dueDate,
        now,
        this.config.get<string>('APP_TIMEZONE')?.trim() || 'UTC',
      ),
      status: item.status,
    }));

    // Add profile completion action if required
    if (
      !profileComplete &&
      !nextSteps.some((step) => step.key === 'complete_profile')
    ) {
      nextSteps.push({
        id: 'profile-incomplete',
        key: 'complete_profile',
        title: 'Complete your health profile',
        description:
          'Add your mobile number, date of birth, gender, and height',
        dueDate: null,
        daysRemaining: null,
        status: ActionItemStatus.PENDING,
      });
    }

    return {
      success: true,
      data: {
        userId: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        status: user.status,
        memberSince: user.createdAt,

        summary: {
          profileComplete,
          healthScore,
          lastCheckup,
          metricsRecorded,
          latestWeightKg: latestWeight?.value ?? null,
          bmi: bmi.bmi,
          bmiCategory: bmi.bmiCategory,
          lastMetricAt: mostRecentMarkerDate,
        },

        nextAppointment: nextAppointment
          ? {
              id: nextAppointment.id,
              bookingCode: nextAppointment.bookingCode,
              collectionMode: nextAppointment.collectionMode,
              preferredDate: nextAppointment.preferredDate,
              scheduledAt: nextAppointment.scheduledAt,
              status: nextAppointment.status,
              tests: nextAppointment.tests,
            }
          : null,

        // Taken from user_subscriptions, which follows the plans table.
        // The fallback is only used when a member has no subscription row yet.
        plan: {
          name: subscription?.planName ?? 'Standard',
          status: subscription?.status ?? PlanStatus.ACTIVE,
          renewsAt: subscription?.renewsAt ?? null,
        },

        unreadMessages,

        recentMarkers: {
          heartRate: this.formatMarker(
            markerMap.get(BiomarkerType.HEART_RATE),
          ),

          bloodPressure: this.formatMarker(
            markerMap.get(BiomarkerType.BLOOD_PRESSURE),
          ),

          bmi: this.formatMarker(
            markerMap.get(BiomarkerType.BMI),
          ),

          vitaminD: this.formatMarker(
            markerMap.get(BiomarkerType.VITAMIN_D),
          ),
        },

        nextSteps,
      },
    };
  }

  // Format biomarker response
  private formatMarker(reading?: BiomarkerReading) {
    if (!reading) {
      return null;
    }

    return {
      value: reading.value,
      secondaryValue: reading.secondaryValue,
      unit: reading.unit,
      recordedAt: reading.recordedAt,
      source: reading.source,
    };
  }

  // Get the latest date
  private pickLatestDate(
    a: Date | null,
    b: Date | null,
  ): Date | null {
    if (!a) return b;
    if (!b) return a;

    return a.getTime() >= b.getTime() ? a : b;
  }

  // Calculate health score
  private computeHealthScore(
    profileComplete: boolean,
    markers: BiomarkerReading[],
  ): number | null {
    if (markers.length === 0) {
      return null;
    }

    let total = 0;
    let count = 0;

    for (const marker of markers) {
      const score = this.scoreMarker(marker);

      if (score !== null) {
        total += score;
        count += 1;
      }
    }

    if (count === 0) {
      return null;
    }

    const baseScore = total / count;
    const profileAdjustment = profileComplete ? 2 : 0;

    return Math.min(
      100,
      Math.max(0, Math.round(baseScore + profileAdjustment)),
    );
  }

  // Score individual biomarker
  private scoreMarker(
    marker: BiomarkerReading,
  ): number | null {
    switch (marker.type) {
      case BiomarkerType.HEART_RATE:
        return marker.value >= 60 && marker.value <= 100
          ? 92
          : 70;

      case BiomarkerType.BLOOD_PRESSURE: {
        const systolic = marker.value;
        const diastolic = marker.secondaryValue ?? 80;

        if (
          systolic >= 90 &&
          systolic <= 120 &&
          diastolic >= 60 &&
          diastolic <= 80
        ) {
          return 95;
        }

        if (systolic <= 135 && diastolic <= 88) {
          return 78;
        }

        return 60;
      }

      case BiomarkerType.BMI:
        if (marker.value >= 18.5 && marker.value <= 24.9) {
          return 95;
        }

        if (marker.value >= 17 && marker.value <= 29.9) {
          return 75;
        }

        return 60;

      case BiomarkerType.VITAMIN_D:
        if (marker.value >= 30 && marker.value <= 80) {
          return 94;
        }

        if (marker.value >= 20) {
          return 74;
        }

        return 58;

      case BiomarkerType.CHOLESTEROL:
        return marker.value < 200
          ? 92
          : marker.value < 240
            ? 74
            : 58;

      case BiomarkerType.WEIGHT:
        return null;

      default:
        return null;
    }
  }
}
