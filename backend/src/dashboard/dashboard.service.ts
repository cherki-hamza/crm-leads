import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getKPIs(userId: string, userRole: string) {
    const leadWhere: any = {};
    if (userRole === 'SALESPERSON') {
      leadWhere.assignedToId = userId;
      leadWhere.assignments = { none: { assignedToId: userId, status: 'pending' } };
    }

    const [
      totalLeads,
      newLeads,
      convertedLeads,
      lostLeads,
      pendingAssignments,
      priceSensitiveLeads,
    ] = await Promise.all([
      this.prisma.lead.count({ where: leadWhere }),
      this.prisma.lead.count({ where: { ...leadWhere, status: 'NEW' } }),
      this.prisma.lead.count({ where: { ...leadWhere, status: 'CONVERTED' } }),
      this.prisma.lead.count({ where: { ...leadWhere, status: 'LOST' } }),
      userRole === 'SALESPERSON'
        ? this.prisma.assignment.count({ where: { assignedToId: userId, status: 'pending' } })
        : this.prisma.assignment.count({ where: { status: 'pending' } }),
      this.prisma.lead.count({ where: { ...leadWhere, lostReason: 'price_too_high' } }),
    ]);

    const conversionRate = totalLeads > 0 ? ((convertedLeads / totalLeads) * 100).toFixed(1) : '0';

    return {
      totalLeads,
      newLeads,
      convertedLeads,
      lostLeads,
      conversionRate: parseFloat(conversionRate),
      pendingAssignments,
      priceSensitiveLeads,
    };
  }

  async getLeadStatusDistribution(userId: string, userRole: string) {
    const where: any = {};
    if (userRole === 'SALESPERSON') {
      where.assignedToId = userId;
      where.assignments = { none: { assignedToId: userId, status: 'pending' } };
    }

    const statuses = ['NEW', 'CONTACTED', 'FOLLOW_UP', 'QUOTATION_SENT', 'NEGOTIATION', 'CONVERTED', 'LOST'];
    const counts = await Promise.all(
      statuses.map(status => this.prisma.lead.count({ where: { ...where, status } })),
    );

    return statuses.map((status, i) => ({ status, count: counts[i] }));
  }

  async getLeadsOverTime(userId: string, userRole: string, days = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const where: any = { createdAt: { gte: startDate } };
    if (userRole === 'SALESPERSON') {
      where.assignedToId = userId;
      where.assignments = { none: { assignedToId: userId, status: 'pending' } };
    }

    const leads = await this.prisma.lead.findMany({
      where,
      select: { createdAt: true, status: true },
      orderBy: { createdAt: 'asc' },
    });

    const trends: Record<string, { date: string; total: number; converted: number; lost: number }> = {};
    leads.forEach(lead => {
      const date = lead.createdAt.toISOString().split('T')[0];
      if (!trends[date]) trends[date] = { date, total: 0, converted: 0, lost: 0 };
      trends[date].total++;
      if (lead.status === 'CONVERTED') trends[date].converted++;
      if (lead.status === 'LOST') trends[date].lost++;
    });

    return Object.values(trends);
  }

  async getSalespersonPerformance() {
    const salesPersons = await this.prisma.user.findMany({
      where: { role: 'SALESPERSON', isActive: true },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        assignedLeads: {
          where: { assignments: { none: { status: 'pending' } } },
          select: { status: true, lostReason: true },
        },
      },
    });

    return salesPersons.map(sp => {
      const totalLeads = sp.assignedLeads.length;
      const converted = sp.assignedLeads.filter(l => l.status === 'CONVERTED').length;
      const lost = sp.assignedLeads.filter(l => l.status === 'LOST').length;
      const priceSensitive = sp.assignedLeads.filter(l => l.lostReason === 'price_too_high').length;

      return {
        id: sp.id,
        name: `${sp.firstName} ${sp.lastName}`,
        totalLeads,
        converted,
        lost,
        conversionRate: totalLeads > 0 ? parseFloat(((converted / totalLeads) * 100).toFixed(1)) : 0,
        priceSensitive,
      };
    });
  }

  async getLostReasonsBreakdown(userId: string, userRole: string) {
    const where: any = { status: 'LOST', lostReason: { not: null } };
    if (userRole === 'SALESPERSON') {
      where.assignedToId = userId;
      where.assignments = { none: { assignedToId: userId, status: 'pending' } };
    }

    const leads = await this.prisma.lead.findMany({
      where,
      select: { lostReason: true },
    });

    const breakdown: Record<string, number> = {};
    leads.forEach(lead => {
      if (lead.lostReason) {
        breakdown[lead.lostReason] = (breakdown[lead.lostReason] || 0) + 1;
      }
    });

    return Object.entries(breakdown).map(([reason, count]) => ({ reason, count }));
  }

  async getPriceSensitivityReport() {
    const leads = await this.prisma.lead.findMany({
      where: { lostReason: 'price_too_high' },
      select: {
        id: true,
        customerName: true,
        budget: true,
        createdAt: true,
        assignedTo: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Group by month for trend
    const monthlyTrend: Record<string, number> = {};
    leads.forEach(lead => {
      const month = lead.createdAt.toISOString().substring(0, 7);
      monthlyTrend[month] = (monthlyTrend[month] || 0) + 1;
    });

    // Group by salesperson
    const bySalesperson: Record<string, number> = {};
    leads.forEach(lead => {
      if (lead.assignedTo) {
        const name = `${lead.assignedTo.firstName} ${lead.assignedTo.lastName}`;
        bySalesperson[name] = (bySalesperson[name] || 0) + 1;
      }
    });

    return {
      total: leads.length,
      leads,
      monthlyTrend: Object.entries(monthlyTrend).map(([month, count]) => ({ month, count })),
      bySalesperson: Object.entries(bySalesperson).map(([name, count]) => ({ name, count })),
    };
  }
}
