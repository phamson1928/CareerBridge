import { Controller, Get, Param, UseGuards } from '@nestjs/common';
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
} from '../common/swagger/swagger.decorators';
import { Role } from '../generated/prisma/client';
import { MatchingService } from './matching.service';

@ApiTags('Skills & Matching')
@ApiBearerAuth('access-token')
@Controller('internships/:internshipId/match')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.STUDENT)
export class InternshipMatchController {
  constructor(private readonly matchingService: MatchingService) {}

  @Get('me')
  @ApiOperation({
    summary: 'Calculate my skill match score against an internship',
    description:
      'Role: STUDENT. Returns deterministic weighted skill overlap and gap breakdown.',
  })
  @ApiParam({ name: 'internshipId', description: 'Internship ID (UUID)' })
  @ApiOkResponse({ description: 'Skill match breakdown computed.' })
  @ApiNotFoundError('Internship or student profile not found.')
  @ApiAuthErrors()
  calculate(
    @Param('internshipId') internshipId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.matchingService.calculateForUser(user.id, internshipId);
  }
}
