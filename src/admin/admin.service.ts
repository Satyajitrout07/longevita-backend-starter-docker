import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, UserStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CreateStaffDto } from './dto/create-staff.dto';
import { ListUsersDto } from './dto/list-users.dto';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';

const BCRYPT_ROUNDS = 12;

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  // Never return passwordHash.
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

  async createStaff(dto: CreateStaffDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const temporaryPassword = dto.password ? undefined : this.makeTemporaryPassword();
    const passwordHash = await bcrypt.hash(
      dto.password ?? temporaryPassword!,
      BCRYPT_ROUNDS,
    );

    try {
      const user = await this.prisma.user.create({
        data: {
          fullName: dto.fullName.trim(),
          email,
          passwordHash,
          role: dto.role,
          status: UserStatus.ACTIVE,
        },
        select: this.safeUserSelect,
      });

      return {
        success: true,
        message: 'Staff account created',
        data: {
          user,
          ...(temporaryPassword ? { temporaryPassword } : {}),
        },
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('An account with this email already exists');
      }
      throw error;
    }
  }

  async listUsers(query: ListUsersDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const search = query.search?.trim();

    const where: Prisma.UserWhereInput = {
      ...(query.role ? { role: query.role } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(search
        ? {
            OR: [
              { fullName: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, users] = await this.prisma.$transaction([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        select: this.safeUserSelect,
        orderBy: [{ createdAt: 'desc' }, { email: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      success: true,
      data: users,
      meta: {
        page,
        limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / limit),
      },
    };
  }

  async updateStatus(actorId: string, userId: string, dto: UpdateUserStatusDto) {
    if (actorId === userId && dto.status === UserStatus.DISABLED) {
      throw new BadRequestException('You cannot disable your own account');
    }

    await this.requireUser(userId);

    const user = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: userId },
        data: { status: dto.status },
        select: this.safeUserSelect,
      });

      if (dto.status === UserStatus.DISABLED) {
        await tx.refreshToken.updateMany({
          where: { userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      return updated;
    });

    return {
      success: true,
      message: 'User status updated',
      data: user,
    };
  }

  async updateRole(actorId: string, userId: string, dto: UpdateUserRoleDto) {
    if (actorId === userId) {
      throw new BadRequestException('You cannot change your own role');
    }

    const current = await this.requireUser(userId);

    const user = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: userId },
        data: { role: dto.role },
        select: this.safeUserSelect,
      });

      if (current.role !== dto.role) {
        await tx.refreshToken.updateMany({
          where: { userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      return updated;
    });

    return {
      success: true,
      message: 'User role updated',
      data: user,
    };
  }

  private async requireUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  private makeTemporaryPassword(): string {
    return `Lv-${randomBytes(9).toString('base64url')}`;
  }
}
