import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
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
import type { AuthUser } from '../auth/types/auth-user.type';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RequirePermission } from '../common/decorators/admin-permissions.decorator';
import { AdminPermission } from '../common/constants/admin-permissions.constants';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import {
  ApiAuthErrors,
  ApiConflictError,
  ApiNotFoundError,
  ApiValidationErrorResponse,
} from '../common/swagger/swagger.decorators';
import { Role } from '../generated/prisma/client';
import { CreateInternshipDto } from './dto/create-internship.dto';
import { CreateInternshipReportDto } from './dto/create-internship-report.dto';
import { ListInternshipReportsQueryDto } from './dto/list-internship-reports-query.dto';
import { ListInternshipsQueryDto } from './dto/list-internships-query.dto';
import { ModerateInternshipDto } from './dto/moderate-internship.dto';
import { RepostInternshipDto } from './dto/repost-internship.dto';
import { ReviewInternshipReportDto } from './dto/review-internship-report.dto';
import { SaveAsTemplateDto } from './dto/save-as-template.dto';
import { UpdateInternshipDto } from './dto/update-internship.dto';
import { InternshipsService } from './internships.service';

@ApiTags('Internships')
@ApiBearerAuth('access-token')
@Controller('internships')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InternshipsController {
  constructor(private readonly internshipsService: InternshipsService) {}

  @Get()
  @ApiOperation({
    summary: 'Browse and filter internship postings',
    description:
      'Authenticated users. Applies role-aware visibility rules and supports pagination, keyword search, major, semester, workType, and skill filters.',
  })
  @ApiOkResponse({ description: 'Paginated internship postings.' })
  @ApiAuthErrors(false)
  list(@Query() query: ListInternshipsQueryDto, @CurrentUser() user: AuthUser) {
    return this.internshipsService.list(query, user);
  }

  @Get('me')
  @Roles(Role.COMPANY)
  @ApiOperation({
    summary: 'List internships posted by my company',
    description: 'Role: COMPANY.',
  })
  @ApiOkResponse({ description: 'Company internship postings retrieved.' })
  @ApiAuthErrors()
  listMine(
    @Query() query: ListInternshipsQueryDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.internshipsService.listMine(query, user.id);
  }

  @Get('reports/admin')
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.INTERNSHIPS)
  @ApiOperation({
    summary: 'List student violation reports on internship postings',
    description: 'Role: ADMIN (Permission: INTERNSHIPS).',
  })
  @ApiOkResponse({ description: 'Paginated internship abuse reports.' })
  @ApiAuthErrors()
  listReports(@Query() query: ListInternshipReportsQueryDto) {
    return this.internshipsService.listReports(query);
  }

  @Patch('reports/:reportId/review')
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.INTERNSHIPS)
  @ApiOperation({
    summary: 'Review a student report on an internship posting',
    description:
      'Role: ADMIN (Permission: INTERNSHIPS). Resolves or dismisses the report and optionally moderates the posting.',
  })
  @ApiParam({ name: 'reportId', description: 'Internship report ID (UUID)' })
  @ApiOkResponse({ description: 'Report reviewed.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Internship report not found.')
  @ApiAuthErrors()
  reviewReport(
    @Param('reportId') reportId: string,
    @Body() dto: ReviewInternshipReportDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.internshipsService.reviewReport(reportId, user.id, dto);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get internship posting details',
    description:
      'Authenticated users. Enforces visibility based on role and moderation state.',
  })
  @ApiParam({ name: 'id', description: 'Internship ID (UUID)' })
  @ApiOkResponse({ description: 'Internship details.' })
  @ApiNotFoundError('Internship not found.')
  @ApiAuthErrors()
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.internshipsService.findOne(id, user);
  }

  @Post()
  @Roles(Role.COMPANY)
  @ApiOperation({
    summary: 'Create an internship posting',
    description: 'Role: COMPANY (requires APPROVED company profile).',
  })
  @ApiCreatedResponse({ description: 'Internship created.' })
  @ApiValidationErrorResponse()
  @ApiAuthErrors()
  create(@Body() dto: CreateInternshipDto, @CurrentUser() user: AuthUser) {
    return this.internshipsService.create(dto, user.id);
  }

  @Patch(':id')
  @Roles(Role.COMPANY)
  @ApiOperation({
    summary: 'Update an internship posting',
    description: 'Role: COMPANY (owner only).',
  })
  @ApiParam({ name: 'id', description: 'Internship ID (UUID)' })
  @ApiOkResponse({ description: 'Internship updated.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Internship not found.')
  @ApiAuthErrors()
  update(
    @Param('id') id: string,
    @Body() dto: UpdateInternshipDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.internshipsService.update(id, dto, user.id);
  }

  @Patch(':id/moderate')
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.INTERNSHIPS)
  @ApiOperation({
    summary: 'Moderate an internship posting',
    description:
      'Role: ADMIN (Permission: INTERNSHIPS). Approve, reject, hide, or restore a posting.',
  })
  @ApiParam({ name: 'id', description: 'Internship ID (UUID)' })
  @ApiOkResponse({ description: 'Internship moderation updated.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Internship not found.')
  @ApiAuthErrors()
  moderate(
    @Param('id') id: string,
    @Body() dto: ModerateInternshipDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.internshipsService.moderate(id, user.id, dto);
  }

  @Post(':id/report')
  @Roles(Role.STUDENT)
  @ApiOperation({
    summary: 'Report an internship posting for policy violation',
    description: 'Role: STUDENT.',
  })
  @ApiParam({ name: 'id', description: 'Internship ID (UUID)' })
  @ApiCreatedResponse({ description: 'Report submitted.' })
  @ApiValidationErrorResponse()
  @ApiConflictError('You have already reported this internship.')
  @ApiNotFoundError('Internship not found.')
  @ApiAuthErrors()
  report(
    @Param('id') id: string,
    @Body() dto: CreateInternshipReportDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.internshipsService.report(id, user.id, dto);
  }

  @Delete(':id')
  @Roles(Role.COMPANY)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Delete an internship posting',
    description: 'Role: COMPANY (owner only).',
  })
  @ApiParam({ name: 'id', description: 'Internship ID (UUID)' })
  @ApiOkResponse({ description: 'Internship deleted.' })
  @ApiNotFoundError('Internship not found.')
  @ApiAuthErrors()
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.internshipsService.remove(id, user.id);
  }

  @Post(':id/save-as-template')
  @Roles(Role.COMPANY)
  @ApiOperation({
    summary: 'Save an internship posting as a reusable template',
    description: 'Role: COMPANY.',
  })
  @ApiParam({ name: 'id', description: 'Internship ID (UUID)' })
  @ApiCreatedResponse({ description: 'Template created from internship.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Internship not found.')
  @ApiAuthErrors()
  saveAsTemplate(
    @Param('id') id: string,
    @Body() dto: SaveAsTemplateDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.internshipsService.saveAsTemplate(id, user.id, dto);
  }

  @Post(':id/repost')
  @Roles(Role.COMPANY)
  @ApiOperation({
    summary: 'Repost an existing internship for a semester',
    description:
      'Role: COMPANY. Clones posting details and skills into a new internship.',
  })
  @ApiParam({ name: 'id', description: 'Source Internship ID (UUID)' })
  @ApiCreatedResponse({ description: 'Internship reposted.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Internship not found.')
  @ApiAuthErrors()
  repost(
    @Param('id') id: string,
    @Body() dto: RepostInternshipDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.internshipsService.repost(id, user.id, dto);
  }
}
