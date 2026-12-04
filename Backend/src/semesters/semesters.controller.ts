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
import { CreateSemesterDto } from './dto/create-semester.dto';
import { ListSemestersQueryDto } from './dto/list-semesters-query.dto';
import { UpdateSemesterStatusDto } from './dto/update-semester-status.dto';
import { UpdateSemesterDto } from './dto/update-semester.dto';
import { SemestersService } from './semesters.service';

@ApiTags('Semesters')
@ApiBearerAuth('access-token')
@Controller('semesters')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SemestersController {
  constructor(private readonly semestersService: SemestersService) {}

  @Get()
  @ApiOperation({
    summary: 'List internship semesters',
    description: 'Authenticated users. Filterable by status and search term.',
  })
  @ApiOkResponse({ description: 'Paginated list of semesters.' })
  @ApiAuthErrors(false)
  list(@Query() query: ListSemestersQueryDto) {
    return this.semestersService.list(query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get semester details by ID',
    description: 'Authenticated users.',
  })
  @ApiParam({ name: 'id', description: 'Semester ID (UUID)' })
  @ApiOkResponse({ description: 'Semester details.' })
  @ApiNotFoundError('Semester not found.')
  @ApiAuthErrors(false)
  findById(@Param('id') id: string) {
    return this.semestersService.findById(id);
  }

  @Post()
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.SEMESTERS)
  @ApiOperation({
    summary: 'Create an internship semester',
    description: 'Role: ADMIN (Permission: SEMESTERS).',
  })
  @ApiCreatedResponse({ description: 'Semester created.' })
  @ApiValidationErrorResponse()
  @ApiConflictError('Semester code already exists.')
  @ApiAuthErrors()
  create(@Body() dto: CreateSemesterDto, @CurrentUser() user: AuthUser) {
    return this.semestersService.create(dto, user.id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.SEMESTERS)
  @ApiOperation({
    summary: 'Update semester metadata and dates',
    description: 'Role: ADMIN (Permission: SEMESTERS).',
  })
  @ApiParam({ name: 'id', description: 'Semester ID (UUID)' })
  @ApiOkResponse({ description: 'Semester updated.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Semester not found.')
  @ApiAuthErrors()
  update(
    @Param('id') id: string,
    @Body() dto: UpdateSemesterDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.semestersService.update(id, dto, user.id);
  }

  @Patch(':id/status')
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.SEMESTERS)
  @ApiOperation({
    summary: 'Update semester lifecycle status',
    description:
      'Role: ADMIN (Permission: SEMESTERS). Transitions between UPCOMING, RECRUITING, ACTIVE, MONITORING, COMPLETED, CANCELLED.',
  })
  @ApiParam({ name: 'id', description: 'Semester ID (UUID)' })
  @ApiOkResponse({ description: 'Semester status updated.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Semester not found.')
  @ApiAuthErrors()
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateSemesterStatusDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.semestersService.updateStatus(id, dto.status, user.id);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.SEMESTERS)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Delete a semester',
    description: 'Role: ADMIN (Permission: SEMESTERS).',
  })
  @ApiParam({ name: 'id', description: 'Semester ID (UUID)' })
  @ApiOkResponse({ description: 'Semester deleted.' })
  @ApiNotFoundError('Semester not found.')
  @ApiAuthErrors()
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.semestersService.remove(id, user.id);
  }
}
