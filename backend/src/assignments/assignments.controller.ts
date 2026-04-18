import {
  Controller, Get, Post, Patch,
  Body, Param, UseGuards, Request,
} from '@nestjs/common';
import { AssignmentsService } from './assignments.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../common/enums';

@Controller('assignments')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AssignmentsController {
  constructor(private assignmentsService: AssignmentsService) {}

  @Post()
  @Roles(Role.SUPER_ADMIN)
  assign(@Body() body: { leadId: string; assignedToId: string }, @Request() req: any) {
    return this.assignmentsService.assign(body, req.user.id);
  }

  @Post('unassign')
  @Roles(Role.SUPER_ADMIN)
  unassign(@Body() body: { leadId: string }) {
    return this.assignmentsService.unassign(body.leadId);
  }

  @Patch(':id/accept')
  accept(@Param('id') id: string, @Request() req: any) {
    return this.assignmentsService.accept(id, req.user.id);
  }

  @Patch(':id/reject')
  reject(
    @Param('id') id: string,
    @Body() body: { reason: string },
    @Request() req: any,
  ) {
    return this.assignmentsService.reject(id, req.user.id, body.reason);
  }

  @Get('lead/:leadId')
  findByLead(@Param('leadId') leadId: string) {
    return this.assignmentsService.findByLead(leadId);
  }

  @Get('pending')
  findPending(@Request() req: any) {
    return this.assignmentsService.findPending(req.user.id);
  }
}
