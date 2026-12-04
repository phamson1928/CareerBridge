import {
  Body,
  Controller,
  Get,
  Param,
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
import { RequirePermission } from '../common/decorators/admin-permissions.decorator';
import { AdminPermission } from '../common/constants/admin-permissions.constants';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import {
  ApiAuthErrors,
  ApiNotFoundError,
  ApiValidationErrorResponse,
} from '../common/swagger/swagger.decorators';
import type { AuthUser } from '../auth/types/auth-user.type';
import { CreateSupportRequestDto } from './dto/create-support-request.dto';
import { ListSupportRequestsQueryDto } from './dto/list-support-requests-query.dto';
import { ReplySupportRequestDto } from './dto/reply-support-request.dto';
import { SupportRequestsService } from './support-requests.service';

@ApiTags('Support Requests')
@ApiBearerAuth('access-token')
@Controller('support-requests')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SupportRequestsController {
  constructor(private readonly supportRequests: SupportRequestsService) {}

  @Post()
  @Roles(Role.STUDENT)
  @ApiOperation({
    summary: 'Submit a student support or dispute request',
    description: 'Role: STUDENT.',
  })
  @ApiCreatedResponse({ description: 'Support request created.' })
  @ApiValidationErrorResponse()
  @ApiAuthErrors()
  create(@Body() dto: CreateSupportRequestDto, @CurrentUser() user: AuthUser) {
    return this.supportRequests.create(dto, user);
  }

  @Get('me')
  @Roles(Role.STUDENT)
  @ApiOperation({
    summary: 'List my support requests',
    description: 'Role: STUDENT.',
  })
  @ApiOkResponse({ description: 'Student support requests retrieved.' })
  @ApiAuthErrors()
  mine(
    @Query() query: ListSupportRequestsQueryDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.supportRequests.listStudent(query, user);
  }

  @Get()
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.SUPPORT)
  @ApiOperation({
    summary: 'List all student support requests',
    description: 'Role: ADMIN (Permission: SUPPORT).',
  })
  @ApiOkResponse({ description: 'Paginated support requests.' })
  @ApiAuthErrors()
  listAll(@Query() query: ListSupportRequestsQueryDto) {
    return this.supportRequests.listAdmin(query);
  }

  @Get(':id')
  @Roles(Role.STUDENT, Role.ADMIN)
  @ApiOperation({
    summary: 'Get support request details',
    description: 'Roles: STUDENT (owner), ADMIN.',
  })
  @ApiParam({ name: 'id', description: 'Support request ID (UUID)' })
  @ApiOkResponse({ description: 'Support request details.' })
  @ApiNotFoundError('Support request not found.')
  @ApiAuthErrors()
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.supportRequests.findOne(id, user);
  }

  @Post(':id/reply')
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.SUPPORT)
  @ApiOperation({
    summary: 'Reply to and update status of a support request',
    description: 'Role: ADMIN (Permission: SUPPORT). Notifies the student.',
  })
  @ApiParam({ name: 'id', description: 'Support request ID (UUID)' })
  @ApiCreatedResponse({ description: 'Reply sent.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Support request not found.')
  @ApiAuthErrors()
  reply(
    @Param('id') id: string,
    @Body() dto: ReplySupportRequestDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.supportRequests.reply(id, dto, user);
  }
}
