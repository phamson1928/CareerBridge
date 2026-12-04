import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { Role } from '../generated/prisma/client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../auth/types/auth-user.type';
import { Roles } from '../common/decorators/roles.decorator';
import { RequirePermission } from '../common/decorators/admin-permissions.decorator';
import { AdminPermission } from '../common/constants/admin-permissions.constants';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import {
  ApiAuthErrors,
  ApiNotFoundError,
} from '../common/swagger/swagger.decorators';
import { AdminDashboardQueryDto } from './dto/admin-dashboard-query.dto';
import { CompanyDashboardQueryDto } from './dto/company-dashboard-query.dto';
import { DashboardService } from './dashboard.service';

@ApiTags('Dashboard & Analytics')
@ApiBearerAuth('access-token')
@Controller('dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('admin')
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.DASHBOARD)
  @ApiOperation({
    summary: 'Get university-wide internship analytics dashboard',
    description:
      'Role: ADMIN (Permission: DASHBOARD). Returns placement rates, company verification pipeline, semester KPIs, and trends.',
  })
  @ApiOkResponse({ description: 'Admin dashboard metrics.' })
  @ApiAuthErrors()
  getAdminDashboard(@Query() query: AdminDashboardQueryDto) {
    return this.dashboardService.getAdminDashboard(query);
  }

  @Get('company')
  @Roles(Role.COMPANY)
  @ApiOperation({
    summary: 'Get recruitment funnel & analytics for my company',
    description:
      'Role: COMPANY. Returns applicant pipeline conversion, SLA compliance, and posting metrics.',
  })
  @ApiOkResponse({ description: 'Company dashboard metrics.' })
  @ApiAuthErrors()
  getCompanyDashboard(
    @CurrentUser() user: AuthUser,
    @Query() query: CompanyDashboardQueryDto,
  ) {
    return this.dashboardService.getCompanyDashboard(user.id, query);
  }

  @Get('company/internships/:id')
  @Roles(Role.COMPANY)
  @ApiOperation({
    summary: 'Get recruitment metrics for a specific internship posting',
    description: 'Role: COMPANY (owner only).',
  })
  @ApiParam({ name: 'id', description: 'Internship ID (UUID)' })
  @ApiOkResponse({ description: 'Per-internship funnel metrics.' })
  @ApiNotFoundError('Internship not found.')
  @ApiAuthErrors()
  getCompanyInternshipStats(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ) {
    return this.dashboardService.getCompanyInternshipStats(user.id, id);
  }
}
