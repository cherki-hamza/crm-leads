import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class QuotationsService {
  constructor(private prisma: PrismaService) {}

  async create(data: {
    leadId: string;
    fileName: string;
    fileUrl: string;
    notes?: string;
  }, userId: string) {
    const quotation = await this.prisma.quotation.create({
      data: {
        fileName: data.fileName,
        fileUrl: data.fileUrl,
        notes: data.notes,
        leadId: data.leadId,
        uploadedById: userId,
      },
      include: {
        uploadedBy: { select: { id: true, firstName: true, lastName: true, avatar: true } },
      },
    });

    await this.prisma.activity.create({
      data: {
        type: 'QUOTATION',
        title: 'Quotation uploaded',
        description: `Quotation "${data.fileName}" was uploaded`,
        leadId: data.leadId,
        userId,
      },
    });

    return quotation;
  }

  async findByLead(leadId: string) {
    return this.prisma.quotation.findMany({
      where: { leadId },
      include: {
        uploadedBy: { select: { id: true, firstName: true, lastName: true, avatar: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: string) {
    const quotation = await this.prisma.quotation.findUnique({
      where: { id },
      include: {
        uploadedBy: { select: { id: true, firstName: true, lastName: true, avatar: true } },
        linkedNotes: {
          include: {
            createdBy: { select: { id: true, firstName: true, lastName: true } },
          },
        },
      },
    });
    if (!quotation) throw new NotFoundException('Quotation not found');
    return quotation;
  }

  async remove(id: string) {
    await this.prisma.quotation.delete({ where: { id } });
    return { message: 'Quotation deleted' };
  }
}
