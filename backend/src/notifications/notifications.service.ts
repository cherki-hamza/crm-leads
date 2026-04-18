import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsGateway } from './notifications.gateway';

@Injectable()
export class NotificationsService {
  constructor(
    private prisma: PrismaService,
  ) {}

  private gateway: NotificationsGateway;

  setGateway(gateway: NotificationsGateway) {
    this.gateway = gateway;
  }

  async create(data: {
    userId: string;
    title: string;
    message: string;
    type: string;
    leadId?: string;
  }) {
    const notification = await this.prisma.notification.create({
      data: {
        userId: data.userId,
        title: data.title,
        message: data.message,
        type: data.type,
        leadId: data.leadId,
      },
    });

    // Send real-time notification via WebSocket
    if (this.gateway) {
      this.gateway.sendToUser(data.userId, notification);
    }

    return notification;
  }

  async findByUser(userId: string, limit = 20) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  async getUnreadCount(userId: string) {
    return this.prisma.notification.count({
      where: { userId, readStatus: false },
    });
  }

  async markAsRead(id: string, userId: string) {
    const notification = await this.prisma.notification.findUnique({ where: { id } });
    if (!notification || notification.userId !== userId) return null;
    if (notification.type === 'ASSIGNMENT') return notification;

    return this.prisma.notification.update({
      where: { id },
      data: { readStatus: true },
    });
  }

  async markAllAsRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, readStatus: false, type: { not: 'ASSIGNMENT' } },
      data: { readStatus: true },
    });
    return { message: 'All notifications marked as read' };
  }
}
