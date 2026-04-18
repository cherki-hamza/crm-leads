import { Controller, Post, Body, Param, UseGuards, Request } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('activities')
@UseGuards(JwtAuthGuard)
export class ActivitiesController {
  constructor(private prisma: PrismaService) {}

  @Post()
  async create(
    @Body() body: { type: string; title: string; description?: string; leadId: string; metadata?: string },
    @Request() req: any,
  ) {
    return this.prisma.activity.create({
      data: {
        type: body.type,
        title: body.title,
        description: body.description,
        metadata: body.metadata,
        leadId: body.leadId,
        userId: req.user.id,
      },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, avatar: true } },
      },
    });
  }
}
