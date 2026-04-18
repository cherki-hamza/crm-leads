import { Controller, Get, Query, UseGuards, Request } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(private dashboardService: DashboardService) {}

  @Get('kpis')
  getKPIs(@Request() req: any) {
    return this.dashboardService.getKPIs(req.user.id, req.user.role);
  }

  @Get('lead-status-distribution')
  getLeadStatusDistribution(@Request() req: any) {
    return this.dashboardService.getLeadStatusDistribution(req.user.id, req.user.role);
  }

  @Get('leads-over-time')
  getLeadsOverTime(@Request() req: any, @Query('days') days?: string) {
    return this.dashboardService.getLeadsOverTime(req.user.id, req.user.role, days ? parseInt(days) : 30);
  }

  @Get('salesperson-performance')
  getSalespersonPerformance() {
    return this.dashboardService.getSalespersonPerformance();
  }

  @Get('lost-reasons')
  getLostReasonsBreakdown(@Request() req: any) {
    return this.dashboardService.getLostReasonsBreakdown(req.user.id, req.user.role);
  }

  @Get('price-sensitivity')
  getPriceSensitivityReport() {
    return this.dashboardService.getPriceSensitivityReport();
  }
}
