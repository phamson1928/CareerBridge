import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Role } from '../generated/prisma/client';
import type { AuthUser } from '../auth/types/auth-user.type';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import {
  ApiAuthErrors,
  ApiRateLimitError,
  ApiValidationErrorResponse,
} from '../common/swagger/swagger.decorators';
import { GenerateRecommendationsDto } from './dto/generate-recommendations.dto';
import { RecommendationsService } from './recommendations.service';

@ApiTags('AI Recommendations')
@ApiBearerAuth('access-token')
@Controller('recommendations')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.STUDENT)
export class RecommendationsController {
  constructor(private readonly recommendations: RecommendationsService) {}

  @Get('internships/me')
  @ApiOperation({
    summary: 'Get cached AI internship recommendations for current student',
    description:
      'Role: STUDENT. Returns profile readiness status and cached ranked internship recommendations.',
  })
  @ApiOkResponse({
    description: 'Current recommendations and readiness metadata.',
  })
  @ApiAuthErrors()
  getCurrent(@CurrentUser() user: AuthUser) {
    return this.recommendations.getCurrent(user.id);
  }

  @Post('internships/me/generate')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 6, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Generate ranked internship recommendations with Gemini AI',
    description:
      'Role: STUDENT. Runs deterministic candidate scoring + Gemini API explanation (with deterministic fallback) and caches the result. Rate limit: 6 requests/minute.',
  })
  @ApiOkResponse({
    description: 'Recommendations generated or returned from cache.',
  })
  @ApiValidationErrorResponse()
  @ApiAuthErrors()
  @ApiRateLimitError()
  generate(
    @Body() dto: GenerateRecommendationsDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.recommendations.generate(user.id, dto.force);
  }
}
