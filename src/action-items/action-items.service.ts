import {
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ActionItemStatus, UserActionItem } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { daysRemainingUntil } from './days-remaining.util';

const DASHBOARD_STATUSES: ActionItemStatus[] = [
  ActionItemStatus.PENDING,
  ActionItemStatus.COMPLETED,
];

type ActionItemView = {
  id: string;
  userId: string;
  key: string;
  title: string;
  description: string | null;
  status: ActionItemStatus;
  dueDate: Date | null;
  daysRemaining: number | null;
  completedAt: Date | null;
  dismissedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

@Injectable()
export class ActionItemsService {
  private readonly logger = new Logger(ActionItemsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly config: ConfigService,
  ) {}

  async list(userId: string) {
    return this.execute(async () => {
      await this.usersService.getProfile(userId);
      const now = new Date();
      const timeZone = this.timeZone();

      const items = await this.prisma.userActionItem.findMany({
        where: {
          userId,
          status: { in: DASHBOARD_STATUSES },
        },
        orderBy: [
          { dueDate: { sort: 'asc', nulls: 'last' } },
          { createdAt: 'asc' },
        ],
      });

      const pending: ActionItemView[] = [];
      const completed: ActionItemView[] = [];

      for (const item of items) {
        const view = this.toActionItem(item, now, timeZone);
        if (item.status === ActionItemStatus.PENDING) {
          pending.push(view);
        } else if (item.status === ActionItemStatus.COMPLETED) {
          completed.push(view);
        }
      }

      return {
        success: true,
        message: 'Action items retrieved successfully',
        data: { pending, completed },
      };
    });
  }

  async complete(userId: string, id: string) {
    return this.execute(async () => {
      const item = await this.transition(userId, id, ActionItemStatus.COMPLETED);
      return {
        success: true,
        message: 'Action item completed successfully',
        data: item,
      };
    });
  }

  async dismiss(userId: string, id: string) {
    return this.execute(async () => {
      const item = await this.transition(userId, id, ActionItemStatus.DISMISSED);
      return {
        success: true,
        message: 'Action item dismissed successfully',
        data: item,
      };
    });
  }

  private async transition(
    userId: string,
    id: string,
    target: typeof ActionItemStatus.COMPLETED | typeof ActionItemStatus.DISMISSED,
  ): Promise<ActionItemView> {
    await this.usersService.getProfile(userId);
    const now = new Date();
    const timeZone = this.timeZone();

    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.userActionItem.findFirst({
        where: { id, userId },
      });

      if (!existing) {
        throw new NotFoundException('Action item not found');
      }

      this.assertPending(existing.status, target);

      const data =
        target === ActionItemStatus.COMPLETED
          ? { status: target, completedAt: now }
          : { status: target, dismissedAt: now };

      const result = await tx.userActionItem.updateMany({
        where: {
          id,
          userId,
          status: ActionItemStatus.PENDING,
        },
        data,
      });

      if (result.count !== 1) {
        const current = await tx.userActionItem.findFirst({
          where: { id, userId },
        });
        if (!current) {
          throw new NotFoundException('Action item not found');
        }
        this.assertPending(current.status, target);
        throw new ConflictException('Only pending action items can be updated');
      }

      const updated = await tx.userActionItem.findFirst({
        where: { id, userId },
      });

      if (!updated) {
        throw new NotFoundException('Action item not found');
      }

      return this.toActionItem(updated, now, timeZone);
    });
  }

  private assertPending(status: ActionItemStatus, target: ActionItemStatus): void {
    if (status === ActionItemStatus.PENDING) {
      return;
    }

    if (
      target === ActionItemStatus.COMPLETED &&
      status === ActionItemStatus.COMPLETED
    ) {
      throw new ConflictException('Action item is already completed');
    }

    if (
      target === ActionItemStatus.DISMISSED &&
      status === ActionItemStatus.DISMISSED
    ) {
      throw new ConflictException('Action item is already dismissed');
    }

    if (
      target === ActionItemStatus.COMPLETED &&
      status === ActionItemStatus.DISMISSED
    ) {
      throw new ConflictException('Dismissed action items cannot be completed');
    }

    if (
      target === ActionItemStatus.DISMISSED &&
      status === ActionItemStatus.COMPLETED
    ) {
      throw new ConflictException('Completed action items cannot be dismissed');
    }

    throw new ConflictException('Only pending action items can be updated');
  }

  private timeZone(): string {
    return this.config.get<string>('APP_TIMEZONE')?.trim() || 'UTC';
  }

  private toActionItem(item: UserActionItem, now: Date, timeZone: string): ActionItemView {
    return {
      id: item.id,
      userId: item.userId,
      key: item.key,
      title: item.title,
      description: item.description,
      status: item.status,
      dueDate: item.dueDate,
      daysRemaining: daysRemainingUntil(item.dueDate, now, timeZone),
      completedAt: item.completedAt,
      dismissedAt: item.dismissedAt,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  }

  private async execute<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      this.logger.error(
        'Action item operation failed',
        error instanceof Error ? error.stack : undefined,
      );
      throw new InternalServerErrorException('Unable to process action items');
    }
  }
}
