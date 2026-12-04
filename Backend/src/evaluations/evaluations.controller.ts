import {
  Body,
  Controller,
  Delete,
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
import { Role } from '../generated/prisma/client';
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
import { CreateEvaluationDto } from './dto/create-evaluation.dto';
import { ListEvaluationsQueryDto } from './dto/list-evaluations-query.dto';
import { UpdateEvaluationDto } from './dto/update-evaluation.dto';
import { EvaluationsService } from './evaluations.service';

@ApiTags('Evaluations')
@ApiBearerAuth('access-token')
@Controller('evaluations')
@UseGuards(JwtAuthGuard, RolesGuard)
export class EvaluationsController {
  constructor(private readonly evaluations: EvaluationsService) {}

  @Post()
  @Roles(Role.COMPANY, Role.LECTURER)
  @ApiOperation({
    summary: 'Submit an internship evaluation for a placement',
    description:
      'Roles: COMPANY, LECTURER. Records scores, rubric remarks, and grade.',
  })
  @ApiCreatedResponse({ description: 'Evaluation created.' })
  @ApiValidationErrorResponse()
  @ApiConflictError(
    'Evaluation already submitted by this evaluator for the placement.',
  )
  @ApiAuthErrors()
  create(@Body() dto: CreateEvaluationDto, @CurrentUser() user: AuthUser) {
    return this.evaluations.create(dto, user);
  }

  @Get('me')
  @Roles(Role.STUDENT, Role.COMPANY, Role.LECTURER, Role.ADMIN)
  @ApiOperation({
    summary: 'List evaluations scoped to the current user',
    description: 'Roles: STUDENT, COMPANY, LECTURER, ADMIN.',
  })
  @ApiOkResponse({ description: 'Evaluations retrieved.' })
  @ApiAuthErrors()
  listMine(
    @Query() query: ListEvaluationsQueryDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.evaluations.listMine(query, user);
  }

  @Get(':id')
  @Roles(Role.STUDENT, Role.COMPANY, Role.LECTURER, Role.ADMIN)
  @ApiOperation({
    summary: 'Get evaluation details by ID',
    description:
      'Roles: STUDENT, COMPANY, LECTURER, ADMIN (scoped by placement).',
  })
  @ApiParam({ name: 'id', description: 'Evaluation ID (UUID)' })
  @ApiOkResponse({ description: 'Evaluation details.' })
  @ApiNotFoundError('Evaluation not found.')
  @ApiAuthErrors()
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.evaluations.findOne(id, user);
  }

  @Patch(':id')
  @Roles(Role.COMPANY, Role.LECTURER)
  @ApiOperation({
    summary: 'Update an evaluation',
    description: 'Roles: COMPANY, LECTURER (author only).',
  })
  @ApiParam({ name: 'id', description: 'Evaluation ID (UUID)' })
  @ApiOkResponse({ description: 'Evaluation updated.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Evaluation not found.')
  @ApiAuthErrors()
  update(
    @Param('id') id: string,
    @Body() dto: UpdateEvaluationDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.evaluations.update(id, dto, user);
  }

  @Delete(':id')
  @Roles(Role.COMPANY, Role.LECTURER)
  @ApiOperation({
    summary: 'Delete an evaluation',
    description: 'Roles: COMPANY, LECTURER (author only).',
  })
  @ApiParam({ name: 'id', description: 'Evaluation ID (UUID)' })
  @ApiOkResponse({ description: 'Evaluation deleted.' })
  @ApiNotFoundError('Evaluation not found.')
  @ApiAuthErrors()
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.evaluations.remove(id, user);
  }
}
