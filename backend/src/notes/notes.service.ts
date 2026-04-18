import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NotesService {
  constructor(private prisma: PrismaService) {}

  async create(data: { content: string; leadId: string; quotationId?: string }, userId: string) {
    const note = await this.prisma.note.create({
      data: {
        content: data.content,
        leadId: data.leadId,
        createdById: userId,
        quotationId: data.quotationId || null,
      },
      include: {
        createdBy: { select: { id: true, firstName: true, lastName: true, avatar: true } },
        quotation: true,
      },
    });

    await this.prisma.activity.create({
      data: {
        type: 'NOTE',
        title: 'Note added',
        description: data.content.substring(0, 200),
        leadId: data.leadId,
        userId,
      },
    });

    return note;
  }

  async findByLead(leadId: string) {
    return this.prisma.note.findMany({
      where: { leadId },
      include: {
        createdBy: { select: { id: true, firstName: true, lastName: true, avatar: true } },
        quotation: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async remove(id: string) {
    await this.prisma.note.delete({ where: { id } });
    return { message: 'Note deleted' };
  }
}
