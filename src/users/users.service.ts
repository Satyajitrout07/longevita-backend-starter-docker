import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { bmiForWeight } from '../biomarkers/bmi.util';
import { UpdateUserProfileDto } from './dto/update-user-profile.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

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

  // Get health dashboard summary
  async getHealthSummary(userId: string) {
    const { data: user } = await this.getProfile(userId);

    const profileComplete = Boolean(
      user.fullName &&
        user.email &&
        user.mobile &&
        user.dateOfBirth &&
        user.gender &&
        user.heightCm,
    );

    const [metricsRecorded, latestReading, latestWeight] = await Promise.all([
      this.prisma.biomarkerReading.count({ where: { userId } }),
      this.prisma.biomarkerReading.findFirst({
        where: { userId },
        orderBy: { recordedAt: 'desc' },
        select: { recordedAt: true },
      }),
      this.prisma.biomarkerReading.findFirst({
        where: { userId, metric: 'WEIGHT' },
        orderBy: { recordedAt: 'desc' },
        select: { value: true },
      }),
    ]);

    const bmi = latestWeight
      ? bmiForWeight(latestWeight.value, user.heightCm)
      : { bmi: null, bmiCategory: null };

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
          healthScore: null,
          lastCheckup: null,
          metricsRecorded,
          latestWeightKg: latestWeight?.value ?? null,
          bmi: bmi.bmi,
          bmiCategory: bmi.bmiCategory,
          lastMetricAt: latestReading?.recordedAt ?? null,
        },
      },
    };
  }
}