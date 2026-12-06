import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { Role } from '../generated/prisma/client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import {
  ApiAuthErrors,
  ApiConflictError,
  ApiNotFoundError,
  ApiValidationErrorResponse,
} from '../common/swagger/swagger.decorators';
import type { AuthUser } from '../auth/types/auth-user.type';
import { CreateReportDto } from './dto/create-report.dto';
import { ListReportsQueryDto } from './dto/list-reports-query.dto';
import { ReviewReportDto } from './dto/review-report.dto';
import { UpdateReportDto } from './dto/update-report.dto';
import { ReportsService } from './reports.service';

@ApiTags('Progress Reports')
@ApiBearerAuth('access-token')
@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReportsController {
  constructor(private readonly reports: ReportsService) { }

  @Post()
  @Roles(Role.STUDENT)
  @ApiOperation({
    summary: 'Create a weekly/progress internship report draft',
    description: 'Role: STUDENT.',
  })
  @ApiCreatedResponse({ description: 'Report draft created.' })
  @ApiValidationErrorResponse()
  @ApiConflictError('Report for this period already exists.')
  @ApiAuthErrors()
  create(@Body() dto: CreateReportDto, @CurrentUser() user: AuthUser) {
    return this.reports.create(dto, user);
  }

  @Get('me')
  @Roles(Role.STUDENT)
  @ApiOperation({
    summary: 'List my submitted and draft reports',
    description: 'Role: STUDENT.',
  })
  @ApiOkResponse({ description: 'Student reports retrieved.' })
  @ApiAuthErrors()
  mine(
    @Query() query: ListReportsQueryDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.reports.listStudent(query, user);
  }

  @Get('supervised')
  @Roles(Role.LECTURER)
  @ApiOperation({
    summary: 'List reports from supervised students',
    description: 'Role: LECTURER.',
  })
  @ApiOkResponse({ description: 'Supervised student reports retrieved.' })
  @ApiAuthErrors()
  supervised(
    @Query() query: ListReportsQueryDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.reports.listSupervised(query, user);
  }

  @Get('company')
  @Roles(Role.COMPANY)
  @ApiOperation({
    summary: 'List progress reports of interns at my company',
    description: 'Role: COMPANY.',
  })
  @ApiOkResponse({ description: 'Company intern reports retrieved.' })
  @ApiAuthErrors()
  company(
    @Query() query: ListReportsQueryDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.reports.listCompany(query, user);
  }

  @Get(':id')
  @Roles(Role.STUDENT, Role.LECTURER, Role.COMPANY, Role.ADMIN)
  @ApiOperation({
    summary: 'Get progress report details by ID',
    description: 'Roles: STUDENT, LECTURER, COMPANY, ADMIN (scoped by placement/supervision).',
  })
  @ApiParam({ name: 'id', description: 'Report ID (UUID)' })
  @ApiOkResponse({ description: 'Report details.' })
  @ApiNotFoundError('Report not found.')
  @ApiAuthErrors()
  one(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.reports.findOne(id, user);
  }

  @Patch(':id')
  @Roles(Role.STUDENT)
  @ApiOperation({
    summary: 'Update a draft or revision-requested report',
    description: 'Role: STUDENT.',
  })
  @ApiParam({ name: 'id', description: 'Report ID (UUID)' })
  @ApiOkResponse({ description: 'Report updated.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Report not found.')
  @ApiAuthErrors()
  update(
    @Param('id') id: string,
    @Body() dto: UpdateReportDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.reports.update(id, dto, user);
  }

  @Post(':id/submit')
  @Roles(Role.STUDENT)
  @ApiOperation({
    summary: 'Submit a report for lecturer review',
    description: 'Role: STUDENT. Transitions status to SUBMITTED and notifies the supervising lecturer.',
  })
  @ApiParam({ name: 'id', description: 'Report ID (UUID)' })
  @ApiCreatedResponse({ description: 'Report submitted.' })
  @ApiNotFoundError('Report not found.')
  @ApiAuthErrors()
  submit(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.reports.submit(id, user);
  }

  @Post(':id/review')
  @Roles(Role.LECTURER)
  @ApiOperation({
    summary: 'Review a submitted student report',
    description: 'Role: LECTURER. Approves or requests revision with feedback and notifies the student.',
  })
  @ApiParam({ name: 'id', description: 'Report ID (UUID)' })
  @ApiCreatedResponse({ description: 'Report reviewed.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Report not found.')
  @ApiAuthErrors()
  review(
    @Param('id') id: string,
    @Body() dto: ReviewReportDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.reports.review(id, dto, user);
  }
}
