import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class LeadsService {
  constructor(private prisma: PrismaService) {}

  async create(data: any, userId: string) {
    const lead = await this.prisma.lead.create({
      data: {
        customerName: data.customerName,
        phone: data.phone,
        email: data.email,
        projectType: data.projectType,
        location: data.location,
        budget: data.budget ? parseFloat(data.budget) : null,
        source: data.source || 'OTHER',
        languages: data.languages || [],
        inquiryDate: data.inquiryDate ? new Date(data.inquiryDate) : new Date(),
        createdById: userId,
      },
      include: {
        assignedTo: { select: { id: true, firstName: true, lastName: true, email: true, avatar: true } },
        createdBy: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    await this.prisma.activity.create({
      data: {
        type: 'CREATED',
        title: 'Lead created',
        description: `Lead ${lead.customerName} was created`,
        leadId: lead.id,
        userId,
      },
    });

    return lead;
  }

  async findAll(filters: {
    status?: string;
    source?: string;
    assignedToId?: string;
    lostReason?: string;
    excludeStatuses?: string;
    priceSensitive?: boolean;
    search?: string;
    page?: number;
    limit?: number;
    userId?: string;
    userRole?: string;
  }) {
    const where: any = {};

    // ACL: Salesperson can only see their assigned leads that they have accepted
    if (filters.userRole === 'SALESPERSON' && filters.userId) {
      where.assignedToId = filters.userId;
      // Hide leads that are currently pending acceptance (no pending assignments allowed)
      where.assignments = { none: { assignedToId: filters.userId, status: 'pending' } };
    } else if (filters.assignedToId) {
      where.assignedToId = filters.assignedToId;
    }

    if (filters.status) {
      where.status = filters.status;
    } else if (filters.excludeStatuses) {
      const statuses = filters.excludeStatuses.split(',');
      where.status = { notIn: statuses };
    }
    
    if (filters.source) where.source = filters.source;
    if (filters.lostReason) where.lostReason = filters.lostReason;
    if (filters.priceSensitive) where.lostReason = 'price_too_high';

    if (filters.search) {
      where.OR = [
        { customerName: { contains: filters.search, mode: 'insensitive' } },
        { email: { contains: filters.search, mode: 'insensitive' } },
        { phone: { contains: filters.search } },
        { projectType: { contains: filters.search, mode: 'insensitive' } },
        { location: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const page = filters.page || 1;
    const limit = filters.limit || 50;
    const skip = (page - 1) * limit;

    const [leads, total] = await Promise.all([
      this.prisma.lead.findMany({
        where,
        include: {
          assignedTo: { select: { id: true, firstName: true, lastName: true, email: true, avatar: true } },
          createdBy: { select: { id: true, firstName: true, lastName: true } },
          _count: { select: { activities: true, tasks: true, notes: true, quotations: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.lead.count({ where }),
    ]);

    return {
      data: leads,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findById(id: string, userId: string, userRole: string) {
    const where: any = { id };
    if (userRole === 'SALESPERSON') {
      where.assignedToId = userId;
    }

    const lead = await this.prisma.lead.findFirst({
      where,
      include: {
        assignedTo: { select: { id: true, firstName: true, lastName: true, email: true, avatar: true } },
        createdBy: { select: { id: true, firstName: true, lastName: true } },
        assignments: {
          include: {
            assignedTo: { select: { id: true, firstName: true, lastName: true, avatar: true } },
            assignedBy: { select: { id: true, firstName: true, lastName: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
        activities: {
          include: {
            user: { select: { id: true, firstName: true, lastName: true, avatar: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
        tasks: {
          include: {
            assignedTo: { select: { id: true, firstName: true, lastName: true, avatar: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
        notes: {
          include: {
            createdBy: { select: { id: true, firstName: true, lastName: true, avatar: true } },
            quotation: true,
          },
          orderBy: { createdAt: 'desc' },
        },
        quotations: {
          include: {
            uploadedBy: { select: { id: true, firstName: true, lastName: true, avatar: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!lead) throw new NotFoundException('Lead not found');
    return lead;
  }

  async update(id: string, data: any, userId: string) {
    const existing = await this.prisma.lead.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Lead not found');

    // Require lostReason when status is LOST
    if (data.status === 'LOST' && !data.lostReason && !existing.lostReason) {
      throw new BadRequestException('Lost reason is required when status is LOST');
    }

    const lead = await this.prisma.lead.update({
      where: { id },
      data: {
        ...(data.customerName && { customerName: data.customerName }),
        ...(data.phone && { phone: data.phone }),
        ...(data.email !== undefined && { email: data.email }),
        ...(data.projectType !== undefined && { projectType: data.projectType }),
        ...(data.location !== undefined && { location: data.location }),
        ...(data.budget !== undefined && { budget: data.budget ? parseFloat(data.budget) : null }),
        ...(data.source && { source: data.source }),
        ...(data.status && { status: data.status }),
        ...(data.lostReason !== undefined && { lostReason: data.lostReason }),
        ...(data.lostNote !== undefined && { lostNote: data.lostNote }),
        ...(data.languages !== undefined && { languages: data.languages }),
        ...(data.assignedToId !== undefined && { assignedToId: data.assignedToId }),
      },
      include: {
        assignedTo: { select: { id: true, firstName: true, lastName: true, email: true, avatar: true } },
        createdBy: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    // Track status changes
    if (data.status && data.status !== existing.status) {
      await this.prisma.activity.create({
        data: {
          type: 'STATUS_CHANGE',
          title: 'Status changed',
          description: `Status changed from ${existing.status} to ${data.status}`,
          metadata: JSON.stringify({ from: existing.status, to: data.status, lostReason: data.lostReason }),
          leadId: id,
          userId,
        },
      });
    }

    return lead;
  }

  async remove(id: string) {
    await this.prisma.lead.delete({ where: { id } });
    return { message: 'Lead deleted successfully' };
  }

  async getTimeline(leadId: string) {
    return this.prisma.activity.findMany({
      where: { leadId },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, avatar: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
