import {
  Controller,
  Get,
  Param,
  Patch,
  Query,
  Body,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { Role } from '../generated/prisma/client';
import type { AuthUser } from '../auth/types/auth-user.type';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RequirePermission } from '../common/decorators/admin-permissions.decorator';
import { AdminPermission } from '../common/constants/admin-permissions.constants';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import {
  ApiAuthErrors,
  ApiNotFoundError,
  ApiValidationErrorResponse,
} from '../common/swagger/swagger.decorators';
import { ListPlacementsQueryDto } from './dto/list-placements-query.dto';
import { UpdatePlacementStatusDto } from './dto/update-placement-status.dto';
import { UpdatePlacementDto } from './dto/update-placement.dto';
import { PlacementsService } from './placements.service';

@ApiTags('Placements')
@ApiBearerAuth('access-token')
@Controller('placements')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PlacementsController {
  constructor(private readonly placementsService: PlacementsService) {}

  @Get()
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.PLACEMENTS)
  @ApiOperation({
    summary: 'List all internship placements',
    description:
      'Role: ADMIN (Permission: PLACEMENTS). Filterable by semester, status, and search term.',
  })
  @ApiOkResponse({ description: 'Paginated list of placements.' })
  @ApiAuthErrors()
  list(@Query() query: ListPlacementsQueryDto) {
    return this.placementsService.list(query);
  }

  @Get('me')
  @Roles(Role.STUDENT, Role.COMPANY, Role.LECTURER, Role.ADMIN)
  @ApiOperation({
    summary: 'List placements scoped to the current user',
    description: 'Roles: STUDENT, COMPANY, LECTURER, ADMIN.',
  })
  @ApiOkResponse({ description: 'Scoped placements retrieved.' })
  @ApiAuthErrors()
  listMine(@CurrentUser() user: AuthUser) {
    return this.placementsService.listMine(user);
  }

  @Get(':id')
  @Roles(Role.ADMIN, Role.STUDENT, Role.COMPANY, Role.LECTURER)
  @ApiOperation({
    summary: 'Get placement details by ID',
    description:
      'Roles: ADMIN, STUDENT, COMPANY, LECTURER (scoped by ownership/supervision).',
  })
  @ApiParam({ name: 'id', description: 'Placement ID (UUID)' })
  @ApiOkResponse({ description: 'Placement details.' })
  @ApiNotFoundError('Placement not found.')
  @ApiAuthErrors()
  findById(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.placementsService.findById(id, user);
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.PLACEMENTS)
  @ApiOperation({
    summary: 'Update placement dates or notes',
    description: 'Role: ADMIN (Permission: PLACEMENTS).',
  })
  @ApiParam({ name: 'id', description: 'Placement ID (UUID)' })
  @ApiOkResponse({ description: 'Placement updated.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Placement not found.')
  @ApiAuthErrors()
  update(
    @Param('id') id: string,
    @Body() dto: UpdatePlacementDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.placementsService.update(id, dto, user.id);
  }

  @Patch(':id/status')
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.PLACEMENTS)
  @ApiOperation({
    summary: 'Transition placement status',
    description: 'Role: ADMIN (Permission: PLACEMENTS).',
  })
  @ApiParam({ name: 'id', description: 'Placement ID (UUID)' })
  @ApiOkResponse({ description: 'Placement status updated.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Placement not found.')
  @ApiAuthErrors()
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdatePlacementStatusDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.placementsService.updateStatus(id, dto, user.id);
  }
}
