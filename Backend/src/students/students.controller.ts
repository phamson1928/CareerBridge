import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  UseGuards,
  Param,
  Put,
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
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import {
  ApiAuthErrors,
  ApiConflictError,
  ApiNotFoundError,
  ApiValidationErrorResponse,
} from '../common/swagger/swagger.decorators';
import { Role } from '../generated/prisma/client';
import { CreateStudentProfileDto } from './dto/create-student-profile.dto';
import { UpdateStudentProfileDto } from './dto/update-student-profile.dto';
import { CreateStudentProjectDto } from './dto/create-student-project.dto';
import { UpdateStudentProjectDto } from './dto/update-student-project.dto';
import { UpdateStudentJobPreferencesDto } from './dto/update-student-job-preferences.dto';
import { StudentsService } from './students.service';

@ApiTags('Students')
@ApiBearerAuth('access-token')
@Controller('students')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.STUDENT)
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @Get('me')
  @ApiOperation({
    summary: 'Get my student profile',
    description:
      'Role: STUDENT. Returns profile details, faculty, major, skills, and projects.',
  })
  @ApiOkResponse({ description: 'Student profile retrieved.' })
  @ApiNotFoundError('Student profile not found.')
  @ApiAuthErrors()
  findMyProfile(@CurrentUser() user: AuthUser) {
    return this.studentsService.findByUserId(user.id);
  }

  @Post('me')
  @ApiOperation({
    summary: 'Create my student profile',
    description:
      'Role: STUDENT. Initializes academic and CV profile for the current student.',
  })
  @ApiCreatedResponse({ description: 'Student profile created.' })
  @ApiValidationErrorResponse()
  @ApiConflictError('Student profile already exists.')
  @ApiAuthErrors()
  createMyProfile(
    @Body() dto: CreateStudentProfileDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.studentsService.create(user.id, dto);
  }

  @Patch('me')
  @ApiOperation({
    summary: 'Update my student profile',
    description:
      'Role: STUDENT. Updates personal info, academic metadata, GPA, CV file, or bio.',
  })
  @ApiOkResponse({ description: 'Student profile updated.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Student profile not found.')
  @ApiAuthErrors()
  updateMyProfile(
    @Body() dto: UpdateStudentProfileDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.studentsService.updateByUserId(user.id, dto);
  }

  @Delete('me')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Delete my student profile',
    description: 'Role: STUDENT.',
  })
  @ApiOkResponse({ description: 'Student profile deleted.' })
  @ApiNotFoundError('Student profile not found.')
  @ApiAuthErrors()
  removeMyProfile(@CurrentUser() user: AuthUser) {
    return this.studentsService.removeByUserId(user.id);
  }

  @Get('me/job-preferences')
  @ApiOperation({
    summary: 'Get my internship job preferences',
    description: 'Role: STUDENT. Used by recommendation and profile matching.',
  })
  @ApiOkResponse({ description: 'Job preferences retrieved.' })
  @ApiNotFoundError('Student profile not found.')
  @ApiAuthErrors()
  getMyJobPreferences(@CurrentUser() user: AuthUser) {
    return this.studentsService.getJobPreferences(user.id);
  }

  @Put('me/job-preferences')
  @ApiOperation({
    summary: 'Update my internship job preferences',
    description:
      'Role: STUDENT. Replaces preferred work types, locations, and career targets.',
  })
  @ApiOkResponse({ description: 'Job preferences updated.' })
  @ApiValidationErrorResponse()
  @ApiAuthErrors()
  updateMyJobPreferences(
    @Body() dto: UpdateStudentJobPreferencesDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.studentsService.updateJobPreferences(user.id, dto);
  }

  @Post('me/projects')
  @ApiOperation({
    summary: 'Add a portfolio project to my student profile',
    description: 'Role: STUDENT.',
  })
  @ApiCreatedResponse({ description: 'Project added.' })
  @ApiValidationErrorResponse()
  @ApiAuthErrors()
  createProject(
    @Body() dto: CreateStudentProjectDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.studentsService.createProject(user.id, dto);
  }

  @Patch('me/projects/:id')
  @ApiOperation({
    summary: 'Update a portfolio project',
    description: 'Role: STUDENT.',
  })
  @ApiParam({ name: 'id', description: 'Student project ID (UUID)' })
  @ApiOkResponse({ description: 'Project updated.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Project not found.')
  @ApiAuthErrors()
  updateProject(
    @Param('id') id: string,
    @Body() dto: UpdateStudentProjectDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.studentsService.updateProject(user.id, id, dto);
  }

  @Delete('me/projects/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Delete a portfolio project',
    description: 'Role: STUDENT.',
  })
  @ApiParam({ name: 'id', description: 'Student project ID (UUID)' })
  @ApiOkResponse({ description: 'Project deleted.' })
  @ApiNotFoundError('Project not found.')
  @ApiAuthErrors()
  removeProject(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.studentsService.removeProject(user.id, id);
  }
}
