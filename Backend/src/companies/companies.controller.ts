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
import { CompaniesService } from './companies.service';
import { ApproveCompanyDto } from './dto/approve-company.dto';
import { CreateCompanyProfileDto } from './dto/create-company-profile.dto';
import { ListCompanyProfilesQueryDto } from './dto/list-company-profiles-query.dto';
import { RejectCompanyDto } from './dto/reject-company.dto';
import { SuspendCompanyDto } from './dto/suspend-company.dto';
import { UnsuspendCompanyDto } from './dto/unsuspend-company.dto';
import { UpdateCompanyProfileDto } from './dto/update-company-profile.dto';

@ApiTags('Companies')
@ApiBearerAuth('access-token')
@Controller('companies')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Get('me')
  @Roles(Role.COMPANY)
  @ApiOperation({
    summary: 'Get my company profile',
    description:
      'Role: COMPANY. Returns current company profile and verification status (or null if uninitialized).',
  })
  @ApiOkResponse({ description: 'Company profile retrieved.' })
  @ApiAuthErrors()
  findMyProfile(@CurrentUser() user: AuthUser) {
    return this.companiesService.findOptionalByUserId(user.id);
  }

  @Post('me')
  @Roles(Role.COMPANY)
  @ApiOperation({
    summary: 'Create my company profile',
    description: 'Role: COMPANY. Creates company profile in DRAFT status.',
  })
  @ApiCreatedResponse({ description: 'Company profile created.' })
  @ApiValidationErrorResponse()
  @ApiConflictError('Company profile already exists.')
  @ApiAuthErrors()
  createMyProfile(
    @Body() dto: CreateCompanyProfileDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.companiesService.create(user.id, dto);
  }

  @Patch('me')
  @Roles(Role.COMPANY)
  @ApiOperation({
    summary: 'Update my company profile',
    description: 'Role: COMPANY.',
  })
  @ApiOkResponse({ description: 'Company profile updated.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Company profile not found.')
  @ApiAuthErrors()
  updateMyProfile(
    @Body() dto: UpdateCompanyProfileDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.companiesService.updateByUserId(user.id, dto);
  }

  @Delete('me')
  @Roles(Role.COMPANY)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Delete my company profile',
    description: 'Role: COMPANY.',
  })
  @ApiOkResponse({ description: 'Company profile deleted.' })
  @ApiNotFoundError('Company profile not found.')
  @ApiAuthErrors()
  removeMyProfile(@CurrentUser() user: AuthUser) {
    return this.companiesService.removeByUserId(user.id);
  }

  @Post('me/submit-verification')
  @Roles(Role.COMPANY)
  @ApiOperation({
    summary: 'Submit company profile for admin verification',
    description:
      'Role: COMPANY. Transitions company status from DRAFT/REJECTED to PENDING review.',
  })
  @ApiOkResponse({ description: 'Company submitted for verification.' })
  @ApiValidationErrorResponse()
  @ApiAuthErrors()
  submitVerification(@CurrentUser() user: AuthUser) {
    return this.companiesService.submitVerification(user.id);
  }

  @Get()
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.COMPANIES)
  @ApiOperation({
    summary: 'List company profiles for moderation',
    description:
      'Role: ADMIN (Permission: COMPANIES). Filterable by verification status and search keyword.',
  })
  @ApiOkResponse({ description: 'Paginated list of companies.' })
  @ApiAuthErrors()
  findAll(@Query() query: ListCompanyProfilesQueryDto) {
    return this.companiesService.findAll(query);
  }

  @Get(':id')
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.COMPANIES)
  @ApiOperation({
    summary: 'Get company profile details by ID',
    description: 'Role: ADMIN (Permission: COMPANIES).',
  })
  @ApiParam({ name: 'id', description: 'Company profile ID (UUID)' })
  @ApiOkResponse({ description: 'Company profile details.' })
  @ApiNotFoundError('Company not found.')
  @ApiAuthErrors()
  findOne(@Param('id') id: string) {
    return this.companiesService.findOne(id);
  }

  @Post(':id/approve')
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.COMPANIES)
  @ApiOperation({
    summary: 'Approve a company verification request',
    description:
      'Role: ADMIN (Permission: COMPANIES). Transitions status to APPROVED and logs audit entry.',
  })
  @ApiParam({ name: 'id', description: 'Company profile ID (UUID)' })
  @ApiOkResponse({ description: 'Company approved.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Company not found.')
  @ApiAuthErrors()
  approve(
    @Param('id') id: string,
    @Body() dto: ApproveCompanyDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.companiesService.approve(id, user.id, dto);
  }

  @Post(':id/reject')
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.COMPANIES)
  @ApiOperation({
    summary: 'Reject a company verification request',
    description:
      'Role: ADMIN (Permission: COMPANIES). Records structured rejection reason code and feedback.',
  })
  @ApiParam({ name: 'id', description: 'Company profile ID (UUID)' })
  @ApiOkResponse({ description: 'Company verification rejected.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Company not found.')
  @ApiAuthErrors()
  reject(
    @Param('id') id: string,
    @Body() dto: RejectCompanyDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.companiesService.reject(id, user.id, dto);
  }

  @Get(':id/suspension-impact')
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.COMPANIES)
  @ApiOperation({
    summary: 'Preview impact of suspending a company',
    description:
      'Role: ADMIN (Permission: COMPANIES). Counts active internships, pending applications, and placements affected.',
  })
  @ApiParam({ name: 'id', description: 'Company profile ID (UUID)' })
  @ApiOkResponse({ description: 'Suspension impact summary.' })
  @ApiNotFoundError('Company not found.')
  @ApiAuthErrors()
  getSuspensionImpact(@Param('id') id: string) {
    return this.companiesService.getSuspensionImpact(id);
  }

  @Post(':id/suspend')
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.COMPANIES)
  @ApiOperation({
    summary: 'Suspend an approved company',
    description:
      'Role: ADMIN (Permission: COMPANIES). Suspends company and closes/pauses active postings.',
  })
  @ApiParam({ name: 'id', description: 'Company profile ID (UUID)' })
  @ApiOkResponse({ description: 'Company suspended.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Company not found.')
  @ApiAuthErrors()
  suspend(
    @Param('id') id: string,
    @Body() dto: SuspendCompanyDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.companiesService.suspend(id, user.id, dto);
  }

  @Post(':id/unsuspend')
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.COMPANIES)
  @ApiOperation({
    summary: 'Unsuspend a suspended company',
    description:
      'Role: ADMIN (Permission: COMPANIES). Restores company status to APPROVED.',
  })
  @ApiParam({ name: 'id', description: 'Company profile ID (UUID)' })
  @ApiOkResponse({ description: 'Company unsuspended.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Company not found.')
  @ApiAuthErrors()
  unsuspend(
    @Param('id') id: string,
    @Body() dto: UnsuspendCompanyDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.companiesService.unsuspend(id, user.id, dto);
  }
}
