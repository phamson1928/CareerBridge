import { Body, Controller, Get, Param, Put, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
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
  ApiNotFoundError,
  ApiValidationErrorResponse,
} from '../common/swagger/swagger.decorators';
import { Role } from '../generated/prisma/client';
import { SyncInternshipSkillsDto } from './dto/sync-internship-skills.dto';
import { SkillsService } from './skills.service';

@ApiTags('Skills & Matching')
@ApiBearerAuth('access-token')
@Controller('internships/:internshipId/skills')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InternshipSkillsController {
  constructor(private readonly skillsService: SkillsService) {}

  @Get()
  @Roles(Role.ADMIN, Role.STUDENT, Role.COMPANY, Role.LECTURER)
  @ApiOperation({
    summary: 'Get required skills for an internship',
    description: 'Roles: ADMIN, STUDENT, COMPANY, LECTURER.',
  })
  @ApiParam({ name: 'internshipId', description: 'Internship ID (UUID)' })
  @ApiOkResponse({ description: 'Internship skills retrieved.' })
  @ApiNotFoundError('Internship not found.')
  @ApiAuthErrors()
  getSkills(@Param('internshipId') internshipId: string) {
    return this.skillsService.getInternshipSkills(internshipId);
  }

  @Put()
  @Roles(Role.ADMIN, Role.COMPANY)
  @ApiOperation({
    summary: 'Replace required skills and weights for an internship',
    description: 'Roles: ADMIN, COMPANY (owner only).',
  })
  @ApiParam({ name: 'internshipId', description: 'Internship ID (UUID)' })
  @ApiOkResponse({ description: 'Internship skills synchronized.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Internship not found.')
  @ApiAuthErrors()
  syncSkills(
    @Param('internshipId') internshipId: string,
    @Body() dto: SyncInternshipSkillsDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.skillsService.syncInternshipSkills(
      internshipId,
      user.id,
      user.role,
      dto,
    );
  }
}
