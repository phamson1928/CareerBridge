import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthUser } from '../auth/types/auth-user.type';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import {
  ApiAuthErrors,
  ApiValidationErrorResponse,
} from '../common/swagger/swagger.decorators';
import { Role } from '../generated/prisma/client';
import { SyncStudentSkillsDto } from './dto/sync-student-skills.dto';
import { SkillsService } from './skills.service';

@ApiTags('Skills & Matching')
@ApiBearerAuth('access-token')
@Controller('students/me/skills')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.STUDENT)
export class StudentSkillsController {
  constructor(private readonly skillsService: SkillsService) {}

  @Get()
  @ApiOperation({
    summary: 'Get my student skills',
    description: 'Role: STUDENT.',
  })
  @ApiOkResponse({ description: 'Student skills retrieved.' })
  @ApiAuthErrors()
  getMine(@CurrentUser() user: AuthUser) {
    return this.skillsService.getStudentSkills(user.id);
  }

  @Put()
  @ApiOperation({
    summary: 'Replace my student skills and proficiency levels',
    description:
      'Role: STUDENT. Syncs the student skill set used for matching and recommendations.',
  })
  @ApiOkResponse({ description: 'Student skills synchronized.' })
  @ApiValidationErrorResponse()
  @ApiAuthErrors()
  syncMine(@Body() dto: SyncStudentSkillsDto, @CurrentUser() user: AuthUser) {
    return this.skillsService.syncStudentSkills(user.id, dto);
  }
}
