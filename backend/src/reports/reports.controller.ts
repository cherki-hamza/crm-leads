import { Controller, Get, Query, Res, UseGuards } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../common/enums';
import type { Response } from 'express';

@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.SUPER_ADMIN)
export class ReportsController {
  constructor(private reportsService: ReportsService) {}

  @Get('sales-performance')
  getSalesPerformance() {
    return this.reportsService.getSalesPerformanceReport();
  }

  @Get('lead-conversion')
  getLeadConversion() {
    return this.reportsService.getLeadConversionReport();
  }

  @Get('lost-reasons')
  getLostReasons() {
    return this.reportsService.getLostReasonReport();
  }

  @Get('export')
  async exportCSV(@Query('type') type: string, @Res() res: Response) {
    const { headers, rows } = await this.reportsService.exportCSV(type || 'leads');

    const csvContent = [
      headers.join(','),
      ...rows.map((row: any[]) => row.map(cell => `"${cell}"`).join(',')),
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=${type || 'leads'}-report.csv`);
    res.send(csvContent);
  }
}
