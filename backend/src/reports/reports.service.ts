import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  async getSalesPerformanceReport() {
    const salesPersons = await this.prisma.user.findMany({
      where: { role: 'SALESPERSON', isActive: true },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        assignedLeads: {
          select: { status: true, lostReason: true, budget: true, createdAt: true },
        },
      },
    });

    return salesPersons.map(sp => {
      const total = sp.assignedLeads.length;
      const converted = sp.assignedLeads.filter(l => l.status === 'CONVERTED').length;
      const lost = sp.assignedLeads.filter(l => l.status === 'LOST').length;
      const active = total - converted - lost;
      const totalBudget = sp.assignedLeads.reduce((sum, l) => sum + (l.budget || 0), 0);

      return {
        name: `${sp.firstName} ${sp.lastName}`,
        email: sp.email,
        totalLeads: total,
        activeLeads: active,
        convertedLeads: converted,
        lostLeads: lost,
        conversionRate: total > 0 ? parseFloat(((converted / total) * 100).toFixed(1)) : 0,
        totalBudget,
      };
    });
  }

  async getLeadConversionReport() {
    const leads = await this.prisma.lead.findMany({
      select: {
        status: true,
        source: true,
        budget: true,
        createdAt: true,
        assignedTo: { select: { firstName: true, lastName: true } },
      },
    });

    // By source
    const bySource: Record<string, { total: number; converted: number }> = {};
    leads.forEach(lead => {
      if (!bySource[lead.source]) bySource[lead.source] = { total: 0, converted: 0 };
      bySource[lead.source].total++;
      if (lead.status === 'CONVERTED') bySource[lead.source].converted++;
    });

    return {
      totalLeads: leads.length,
      convertedLeads: leads.filter(l => l.status === 'CONVERTED').length,
      bySource: Object.entries(bySource).map(([source, data]) => ({
        source,
        total: data.total,
        converted: data.converted,
        rate: data.total > 0 ? parseFloat(((data.converted / data.total) * 100).toFixed(1)) : 0,
      })),
    };
  }

  async getLostReasonReport() {
    const leads = await this.prisma.lead.findMany({
      where: { status: 'LOST' },
      select: {
        lostReason: true,
        budget: true,
        source: true,
        customerName: true,
        assignedTo: { select: { firstName: true, lastName: true } },
        createdAt: true,
      },
    });

    const byReason: Record<string, { count: number; totalBudget: number }> = {};
    leads.forEach(lead => {
      const reason = lead.lostReason || 'unknown';
      if (!byReason[reason]) byReason[reason] = { count: 0, totalBudget: 0 };
      byReason[reason].count++;
      byReason[reason].totalBudget += lead.budget || 0;
    });

    return {
      totalLost: leads.length,
      byReason: Object.entries(byReason).map(([reason, data]) => ({
        reason,
        count: data.count,
        totalBudget: data.totalBudget,
        percentage: leads.length > 0 ? parseFloat(((data.count / leads.length) * 100).toFixed(1)) : 0,
      })),
      leads,
    };
  }

  async exportCSV(reportType: string) {
    let data: any[];
    let headers: string[];

    switch (reportType) {
      case 'leads': {
        data = await this.prisma.lead.findMany({
          include: {
            assignedTo: { select: { firstName: true, lastName: true } },
          },
        });
        headers = ['Customer Name', 'Phone', 'Email', 'Project Type', 'Location', 'Budget', 'Source', 'Status', 'Lost Reason', 'Assigned To', 'Created At'];
        const rows = data.map(l => [
          l.customerName, l.phone, l.email || '', l.projectType || '', l.location || '',
          l.budget || '', l.source, l.status, l.lostReason || '',
          l.assignedTo ? `${l.assignedTo.firstName} ${l.assignedTo.lastName}` : '',
          l.createdAt.toISOString(),
        ]);
        return { headers, rows };
      }
      case 'sales-performance': {
        const report = await this.getSalesPerformanceReport();
        headers = ['Name', 'Email', 'Total Leads', 'Active', 'Converted', 'Lost', 'Conversion Rate', 'Total Budget'];
        const rows = report.map(r => [
          r.name, r.email, r.totalLeads, r.activeLeads, r.convertedLeads, r.lostLeads,
          `${r.conversionRate}%`, r.totalBudget,
        ]);
        return { headers, rows };
      }
      default:
        return { headers: [], rows: [] };
    }
  }
}
