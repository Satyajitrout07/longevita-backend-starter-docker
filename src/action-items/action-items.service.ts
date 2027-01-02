import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ActionItemStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { daysRemainingUntil } from './days-remaining.util';

@Injectable()
export class ActionItemsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async findAll(userId: string, status?: ActionItemStatus) {
    const now = new Date();
    const timeZone = this.timeZone();
    const actionItems = await this.prisma.userActionItem.findMany({
      where: {
        userId,
        ...(status ? { status } : {}),
      },
      orderBy: {
        dueDate: 'asc',
      },
    });

    return {
      success: true,
      data: actionItems.map((item) => ({
        ...item,
        daysRemaining: daysRemainingUntil(item.dueDate, now, timeZone),
      })),
    };
  }

  async complete(userId: string, id: string) {
    const result = await this.prisma.userActionItem.updateMany({
      where: {
        id,
        userId,
        status: ActionItemStatus.PENDING,
      },
      data: {
        status: ActionItemStatus.COMPLETED,
        completedAt: new Date(),
      },
    });

    if (result.count === 0) {
      await this.rejectUnavailableTransition(
        userId,
        id,
        ActionItemStatus.COMPLETED,
      );
    }

    return {
      success: true,
      message: 'Action item completed successfully',
    };
  }

  async dismiss(userId: string, id: string) {
    const result = await this.prisma.userActionItem.updateMany({
      where: {
        id,
        userId,
        status: ActionItemStatus.PENDING,
      },
      data: {
        status: ActionItemStatus.DISMISSED,
        dismissedAt: new Date(),
      },
    });

    if (result.count === 0) {
      await this.rejectUnavailableTransition(
        userId,
        id,
        ActionItemStatus.DISMISSED,
      );
    }

    return {
      success: true,
      message: 'Action item dismissed successfully',
    };
  }

  private async rejectUnavailableTransition(
    userId: string,
    id: string,
    target: typeof ActionItemStatus.COMPLETED | typeof ActionItemStatus.DISMISSED,
  ): Promise<never> {
    const item = await this.prisma.userActionItem.findFirst({
      where: { id, userId },
    });

    if (!item) {
      throw new NotFoundException('Action item not found');
    }

    if (
      target === ActionItemStatus.COMPLETED &&
      item.status === ActionItemStatus.COMPLETED
    ) {
      throw new ConflictException('Action item is already completed');
    }

    if (
      target === ActionItemStatus.DISMISSED &&
      item.status === ActionItemStatus.DISMISSED
    ) {
      throw new ConflictException('Action item is already dismissed');
    }

    if (
      target === ActionItemStatus.COMPLETED &&
      item.status === ActionItemStatus.DISMISSED
    ) {
      throw new ConflictException('Dismissed action items cannot be completed');
    }

    if (
      target === ActionItemStatus.DISMISSED &&
      item.status === ActionItemStatus.COMPLETED
    ) {
      throw new ConflictException('Completed action items cannot be dismissed');
    }

    throw new ConflictException(
      target === ActionItemStatus.COMPLETED
        ? 'Only pending action items can be completed'
        : 'Only pending action items can be dismissed',
    );
  }

  private timeZone(): string {
    return this.config.get<string>('APP_TIMEZONE')?.trim() || 'UTC';
  }
}
