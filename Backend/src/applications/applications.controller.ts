import {
  Body,
  Controller,
  Delete,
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
import { ApplicationsService } from './applications.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import {
  ApiAuthErrors,
  ApiConflictError,
  ApiNotFoundError,
  ApiValidationErrorResponse,
} from '../common/swagger/swagger.decorators';
import type { AuthUser } from '../auth/types/auth-user.type';
import { Role } from '../generated/prisma/client';
import { CreateApplicationDto } from './dto/create-application.dto';
import { ListApplicationsQueryDto } from './dto/list-applications-query.dto';
import { UpdateApplicationStatusDto } from './dto/update-application-status.dto';
import { ScheduleInterviewDto } from './dto/schedule-interview.dto';
import { SendOfferDto } from './dto/send-offer.dto';
import { RejectApplicationDto } from './dto/reject-application.dto';
import { EmailPreviewQueryDto } from './dto/email-preview-query.dto';

@ApiTags('Applications')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('applications')
export class ApplicationsController {
  constructor(private readonly applicationsService: ApplicationsService) {}

  @Post()
  @Roles(Role.STUDENT)
  @ApiOperation({
    summary: 'Apply for an internship',
    description:
      'Role: STUDENT. Submits CV and cover note, computes skill match snapshot, and enqueues an AI CV scan job if auto-scan is enabled by the company.',
  })
  @ApiCreatedResponse({ description: 'Application submitted.' })
  @ApiValidationErrorResponse()
  @ApiConflictError('Student has already applied or has an active placement.')
  @ApiAuthErrors()
  create(@Body() dto: CreateApplicationDto, @CurrentUser() user: AuthUser) {
    return this.applicationsService.create(dto, user);
  }

  @Get()
  @Roles(Role.ADMIN)
  @ApiOperation({
    summary: 'List all applications across the platform',
    description: 'Role: ADMIN.',
  })
  @ApiOkResponse({ description: 'Paginated list of applications.' })
  @ApiAuthErrors()
  list(
    @Query() query: ListApplicationsQueryDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.applicationsService.list(query, user);
  }

  @Get('me')
  @Roles(Role.STUDENT, Role.COMPANY, Role.ADMIN)
  @ApiOperation({
    summary: 'List applications scoped to the current user',
    description: 'Roles: STUDENT, COMPANY, ADMIN.',
  })
  @ApiOkResponse({ description: 'Scoped applications list.' })
  @ApiAuthErrors()
  findMine(
    @Query() query: ListApplicationsQueryDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.applicationsService.findMine(query, user);
  }

  @Get(':id/history')
  @Roles(Role.STUDENT, Role.COMPANY, Role.ADMIN)
  @ApiOperation({
    summary: 'Get application status transition & email history',
    description: 'Roles: STUDENT, COMPANY, ADMIN (scoped by ownership).',
  })
  @ApiParam({ name: 'id', description: 'Application ID (UUID)' })
  @ApiOkResponse({ description: 'Application timeline history.' })
  @ApiNotFoundError('Application not found.')
  @ApiAuthErrors()
  history(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.applicationsService.getHistory(id, user);
  }

  @Get(':id/email-preview')
  @Roles(Role.COMPANY, Role.ADMIN)
  @ApiOperation({
    summary: 'Preview notification email template for an application action',
    description: 'Roles: COMPANY, ADMIN.',
  })
  @ApiParam({ name: 'id', description: 'Application ID (UUID)' })
  @ApiOkResponse({ description: 'Rendered email subject and HTML preview.' })
  @ApiNotFoundError('Application not found.')
  @ApiAuthErrors()
  previewEmail(
    @Param('id') id: string,
    @Query() query: EmailPreviewQueryDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.applicationsService.previewEmail(id, query, user);
  }

  @Get(':id')
  @Roles(Role.STUDENT, Role.COMPANY, Role.ADMIN)
  @ApiOperation({
    summary: 'Get application details by ID',
    description: 'Roles: STUDENT, COMPANY, ADMIN (scoped by ownership).',
  })
  @ApiParam({ name: 'id', description: 'Application ID (UUID)' })
  @ApiOkResponse({
    description: 'Application details including AI scan result.',
  })
  @ApiNotFoundError('Application not found.')
  @ApiAuthErrors()
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.applicationsService.findOne(id, user);
  }

  @Patch(':id/status')
  @Roles(Role.STUDENT, Role.COMPANY, Role.ADMIN)
  @ApiOperation({
    summary: 'Transition application status',
    description:
      'Roles: STUDENT, COMPANY, ADMIN. Enforces valid state transitions per role.',
  })
  @ApiParam({ name: 'id', description: 'Application ID (UUID)' })
  @ApiOkResponse({ description: 'Application status updated.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Application not found.')
  @ApiAuthErrors()
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateApplicationStatusDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.applicationsService.updateStatus(id, dto, user);
  }

  @Post(':id/interview')
  @Roles(Role.COMPANY, Role.ADMIN)
  @ApiOperation({
    summary: 'Schedule an interview for an applicant',
    description:
      'Roles: COMPANY, ADMIN. Transitions status, creates interview event, and sends email/real-time notification.',
  })
  @ApiParam({ name: 'id', description: 'Application ID (UUID)' })
  @ApiCreatedResponse({ description: 'Interview scheduled.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Application not found.')
  @ApiAuthErrors()
  scheduleInterview(
    @Param('id') id: string,
    @Body() dto: ScheduleInterviewDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.applicationsService.scheduleInterview(id, dto, user);
  }

  @Post(':id/offer')
  @Roles(Role.COMPANY, Role.ADMIN)
  @ApiOperation({
    summary: 'Send an internship offer to an applicant',
    description:
      'Roles: COMPANY, ADMIN. Dispatches offer details and notifies student.',
  })
  @ApiParam({ name: 'id', description: 'Application ID (UUID)' })
  @ApiCreatedResponse({ description: 'Offer sent.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Application not found.')
  @ApiAuthErrors()
  sendOffer(
    @Param('id') id: string,
    @Body() dto: SendOfferDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.applicationsService.sendOffer(id, dto, user);
  }

  @Post(':id/reject')
  @Roles(Role.COMPANY, Role.ADMIN)
  @ApiOperation({
    summary: 'Reject an application with feedback',
    description: 'Roles: COMPANY, ADMIN.',
  })
  @ApiParam({ name: 'id', description: 'Application ID (UUID)' })
  @ApiCreatedResponse({ description: 'Application rejected.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Application not found.')
  @ApiAuthErrors()
  rejectApplication(
    @Param('id') id: string,
    @Body() dto: RejectApplicationDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.applicationsService.rejectApplication(id, dto, user);
  }

  @Post(':id/offer/accept')
  @Roles(Role.STUDENT)
  @ApiOperation({
    summary: 'Accept an internship offer',
    description:
      'Role: STUDENT. Accepts the offer, creates an active InternshipPlacement, and withdraws/closes conflicting pending applications.',
  })
  @ApiParam({ name: 'id', description: 'Application ID (UUID)' })
  @ApiCreatedResponse({ description: 'Offer accepted and placement created.' })
  @ApiConflictError('Student already has an active placement or offer expired.')
  @ApiNotFoundError('Application not found.')
  @ApiAuthErrors()
  acceptOffer(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.applicationsService.acceptOffer(id, user);
  }

  @Post(':id/offer/decline')
  @Roles(Role.STUDENT)
  @ApiOperation({
    summary: 'Decline an internship offer',
    description: 'Role: STUDENT.',
  })
  @ApiParam({ name: 'id', description: 'Application ID (UUID)' })
  @ApiCreatedResponse({ description: 'Offer declined.' })
  @ApiNotFoundError('Application not found.')
  @ApiAuthErrors()
  declineOffer(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.applicationsService.declineOffer(id, user);
  }

  @Post(':id/emails/:logId/resend')
  @Roles(Role.COMPANY, Role.ADMIN)
  @ApiOperation({
    summary: 'Resend a failed application email log',
    description: 'Roles: COMPANY, ADMIN.',
  })
  @ApiParam({ name: 'id', description: 'Application ID (UUID)' })
  @ApiParam({ name: 'logId', description: 'Application email log ID (UUID)' })
  @ApiCreatedResponse({ description: 'Email resend attempted.' })
  @ApiNotFoundError('Application or email log not found.')
  @ApiAuthErrors()
  resendEmail(
    @Param('id') id: string,
    @Param('logId') logId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.applicationsService.resendEmail(id, logId, user);
  }

  @Delete(':id')
  @Roles(Role.STUDENT, Role.COMPANY, Role.ADMIN)
  @ApiOperation({
    summary: 'Delete or withdraw an application',
    description: 'Roles: STUDENT, COMPANY, ADMIN.',
  })
  @ApiParam({ name: 'id', description: 'Application ID (UUID)' })
  @ApiOkResponse({ description: 'Application removed.' })
  @ApiNotFoundError('Application not found.')
  @ApiAuthErrors()
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.applicationsService.remove(id, user);
  }
}
