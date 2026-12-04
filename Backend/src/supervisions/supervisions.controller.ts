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
import { CreateSupervisionDto } from './dto/create-supervision.dto';
import { ListLecturerOptionsQueryDto } from './dto/list-lecturer-options-query.dto';
import { ListSupervisionsQueryDto } from './dto/list-supervisions-query.dto';
import { UpdateSupervisionDto } from './dto/update-supervision.dto';
import { UpdateSupervisionStatusDto } from './dto/update-supervision-status.dto';
import { SupervisionsService } from './supervisions.service';

@ApiTags('Supervisions')
@ApiBearerAuth('access-token')
@Controller('supervisions')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SupervisionsController {
  constructor(private readonly supervisionsService: SupervisionsService) {}

  @Get()
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.PLACEMENTS)
  @ApiOperation({
    summary: 'List all lecturer supervision assignments',
    description: 'Role: ADMIN (Permission: PLACEMENTS).',
  })
  @ApiOkResponse({ description: 'Paginated list of supervisions.' })
  @ApiAuthErrors()
  list(@Query() query: ListSupervisionsQueryDto) {
    return this.supervisionsService.list(query);
  }

  @Get('me')
  @Roles(Role.LECTURER)
  @ApiOperation({
    summary: 'List students supervised by the current lecturer',
    description: 'Role: LECTURER.',
  })
  @ApiOkResponse({ description: 'Lecturer supervisions retrieved.' })
  @ApiAuthErrors()
  listMine(@CurrentUser() user: AuthUser) {
    return this.supervisionsService.listMine(user);
  }

  @Get('lecturer-options')
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.PLACEMENTS)
  @ApiOperation({
    summary: 'List eligible lecturers for supervision assignment',
    description:
      'Role: ADMIN (Permission: PLACEMENTS). Returns lecturers with current supervision load.',
  })
  @ApiOkResponse({ description: 'Lecturer options retrieved.' })
  @ApiAuthErrors()
  lecturerOptions(@Query() query: ListLecturerOptionsQueryDto) {
    return this.supervisionsService.lecturerOptions(query);
  }

  @Get(':id')
  @Roles(Role.ADMIN, Role.LECTURER)
  @ApiOperation({
    summary: 'Get supervision details by ID',
    description: 'Roles: ADMIN, LECTURER.',
  })
  @ApiParam({ name: 'id', description: 'Supervision ID (UUID)' })
  @ApiOkResponse({ description: 'Supervision details.' })
  @ApiNotFoundError('Supervision not found.')
  @ApiAuthErrors()
  findById(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.supervisionsService.findById(id, user);
  }

  @Post()
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.PLACEMENTS)
  @ApiOperation({
    summary: 'Assign a lecturer to supervise a placement',
    description: 'Role: ADMIN (Permission: PLACEMENTS).',
  })
  @ApiCreatedResponse({ description: 'Supervision assigned.' })
  @ApiValidationErrorResponse()
  @ApiConflictError('Placement already has an active supervision.')
  @ApiAuthErrors()
  assign(@Body() dto: CreateSupervisionDto, @CurrentUser() user: AuthUser) {
    return this.supervisionsService.assign(dto, user.id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.PLACEMENTS)
  @ApiOperation({
    summary: 'Reassign or update supervision details',
    description: 'Role: ADMIN (Permission: PLACEMENTS).',
  })
  @ApiParam({ name: 'id', description: 'Supervision ID (UUID)' })
  @ApiOkResponse({ description: 'Supervision updated.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Supervision not found.')
  @ApiAuthErrors()
  update(
    @Param('id') id: string,
    @Body() dto: UpdateSupervisionDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.supervisionsService.update(id, dto, user.id);
  }

  @Patch(':id/status')
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.PLACEMENTS)
  @ApiOperation({
    summary: 'Toggle or complete supervision status',
    description: 'Role: ADMIN (Permission: PLACEMENTS).',
  })
  @ApiParam({ name: 'id', description: 'Supervision ID (UUID)' })
  @ApiOkResponse({ description: 'Supervision status updated.' })
  @ApiNotFoundError('Supervision not found.')
  @ApiAuthErrors()
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateSupervisionStatusDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.supervisionsService.updateStatus(id, user.id);
  }
}
