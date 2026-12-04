import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../common/decorators/roles.decorator';
import { SuperAdminOnly } from '../common/decorators/admin-permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import {
  ApiAuthErrors,
  ApiNotFoundError,
} from '../common/swagger/swagger.decorators';
import { Role } from '../generated/prisma/client';
import { AuditLogsService } from './audit-logs.service';
import { ListAuditLogsQueryDto } from './dto/list-audit-logs-query.dto';

@ApiTags('Audit Logs (Admin)')
@ApiBearerAuth('access-token')
@Controller('audit-logs')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@SuperAdminOnly()
export class AuditLogsController {
  constructor(private readonly auditLogsService: AuditLogsService) {}

  @Get()
  @ApiOperation({
    summary: 'List system audit logs',
    description:
      'Super Admin only. Tracks sensitive moderation, user, and lifecycle actions.',
  })
  @ApiOkResponse({ description: 'Paginated audit log entries.' })
  @ApiAuthErrors()
  list(@Query() query: ListAuditLogsQueryDto) {
    return this.auditLogsService.list(query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get audit log entry by ID',
    description: 'Super Admin only.',
  })
  @ApiParam({ name: 'id', description: 'Audit log ID (UUID)' })
  @ApiOkResponse({ description: 'Audit log details.' })
  @ApiNotFoundError('Audit log not found.')
  @ApiAuthErrors()
  findOne(@Param('id') id: string) {
    return this.auditLogsService.findOne(id);
  }
}
