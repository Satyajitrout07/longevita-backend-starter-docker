import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma, UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { ListMessagesQueryDto } from './dto/list-messages-query.dto';

@Injectable()
export class CareMessagesService {
  constructor(private readonly prisma: PrismaService) {}

  async listMine(userId: string, query: ListMessagesQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Prisma.CareMessageWhereInput = {
      userId,
      ...(query.isRead === undefined ? {} : { isRead: query.isRead }),
    };

    const [total, messages] = await this.prisma.$transaction([
      this.prisma.careMessage.count({ where }),
      this.prisma.careMessage.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      success: true,
      data: messages,
      meta: {
        page,
        limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / limit),
      },
    };
  }

  async markRead(userId: string, messageId: string) {
    const message = await this.findOwnMessage(userId, messageId);
    if (message.isRead) {
      return { success: true, message: 'Message is already read', data: message };
    }

    const updated = await this.prisma.careMessage.update({
      where: { id: messageId },
      data: { isRead: true, readAt: new Date() },
    });

    return { success: true, message: 'Message marked as read', data: updated };
  }

  async markAllRead(userId: string) {
    const result = await this.prisma.careMessage.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });

    return {
      success: true,
      message: 'All messages marked as read',
      data: { updated: result.count },
    };
  }

  async send(senderId: string, senderRole: UserRole, dto: CreateMessageDto) {
    const sender = await this.prisma.user.findUnique({
      where: { id: senderId },
      select: { id: true, fullName: true, status: true },
    });
    if (!sender || sender.status !== 'ACTIVE') {
      throw new UnauthorizedException('User account is not active');
    }

    const member = await this.prisma.user.findUnique({
      where: { id: dto.userId },
      select: { id: true, role: true, status: true },
    });
    if (!member) {
      throw new NotFoundException('Member not found');
    }
    if (member.role !== UserRole.MEMBER) {
      throw new BadRequestException('Care messages can only be sent to members');
    }
    if (member.status !== 'ACTIVE') {
      throw new BadRequestException('Member account is not active');
    }

    const body = dto.body.trim();
    if (!body) {
      throw new BadRequestException('Message body is required');
    }

    const message = await this.prisma.careMessage.create({
      data: {
        userId: member.id,
        senderName: sender.fullName,
        senderRole,
        body,
      },
    });

    return {
      success: true,
      message: 'Care message sent',
      data: message,
    };
  }

  private async findOwnMessage(userId: string, messageId: string) {
    const message = await this.prisma.careMessage.findUnique({
      where: { id: messageId },
    });
    if (!message) {
      throw new NotFoundException('Care message not found');
    }
    if (message.userId !== userId) {
      throw new ForbiddenException('You cannot update another member message');
    }
    return message;
  }
}
