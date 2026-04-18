import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TasksService {
  constructor(private prisma: PrismaService) {}

  async create(data: any, userId: string) {
    const task = await this.prisma.task.create({
      data: {
        title: data.title,
        description: data.description,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        leadId: data.leadId,
        assignedToId: data.assignedToId || userId,
      },
      include: {
        assignedTo: { select: { id: true, firstName: true, lastName: true, avatar: true } },
        lead: { select: { id: true, customerName: true } },
      },
    });

    await this.prisma.activity.create({
      data: {
        type: 'TASK',
        title: 'Task created',
        description: `Task "${task.title}" was created`,
        leadId: data.leadId,
        userId,
      },
    });

    return task;
  }

  async findByLead(leadId: string) {
    return this.prisma.task.findMany({
      where: { leadId },
      include: {
        assignedTo: { select: { id: true, firstName: true, lastName: true, avatar: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByUser(userId: string) {
    return this.prisma.task.findMany({
      where: { assignedToId: userId },
      include: {
        lead: { select: { id: true, customerName: true } },
        assignedTo: { select: { id: true, firstName: true, lastName: true, avatar: true } },
      },
      orderBy: [{ status: 'asc' }, { dueDate: 'asc' }],
    });
  }

  async update(id: string, data: any, userId: string) {
    const task = await this.prisma.task.findUnique({ where: { id } });
    if (!task) throw new NotFoundException('Task not found');

    const updated = await this.prisma.task.update({
      where: { id },
      data: {
        ...(data.title && { title: data.title }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.dueDate && { dueDate: new Date(data.dueDate) }),
        ...(data.status && { status: data.status }),
      },
      include: {
        assignedTo: { select: { id: true, firstName: true, lastName: true, avatar: true } },
      },
    });

    if (data.status && data.status !== task.status) {
      await this.prisma.activity.create({
        data: {
          type: 'TASK',
          title: data.status === 'completed' ? 'Task completed' : 'Task reopened',
          description: `Task "${task.title}" was ${data.status === 'completed' ? 'completed' : 'reopened'}`,
          leadId: task.leadId,
          userId,
        },
      });
    }

    return updated;
  }

  async remove(id: string) {
    await this.prisma.task.delete({ where: { id } });
    return { message: 'Task deleted' };
  }
}
