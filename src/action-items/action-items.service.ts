import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { PrismaService,  } from '../prisma/prisma.service';
import { ActionItemStatus } from '@prisma/client';
@Injectable()
export class ActionItemsService {
  constructor(private readonly prisma: PrismaService) {}

  
  private calculateDaysRemaining(dueDate: Date | null): number | null {
    if (!dueDate) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);

    return Math.ceil(
      (due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
    );
  }

  async findAll(userId: string, status?: ActionItemStatus) {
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
        daysRemaining: this.calculateDaysRemaining(item.dueDate),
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
      const item = await this.prisma.userActionItem.findFirst({
        where: { id, userId },
      });

      if (!item) {
        throw new NotFoundException('Action item not found');
      }

      throw new ConflictException(
        'Only pending action items can be completed',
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
      },
    });

    if (result.count === 0) {
      const item = await this.prisma.userActionItem.findFirst({
        where: { id, userId },
      });

      if (!item) {
        throw new NotFoundException('Action item not found');
      }

      throw new ConflictException(
        'Only pending action items can be dismissed',
      );
    }

    return {
      success: true,
      message: 'Action item dismissed successfully',
    };
  }
}