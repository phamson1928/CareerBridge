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
import { CreateSkillDto } from './dto/create-skill.dto';
import { ListSkillsQueryDto } from './dto/list-skills-query.dto';
import { UpdateSkillDto } from './dto/update-skill.dto';
import { SkillsService } from './skills.service';

@ApiTags('Skills & Matching')
@ApiBearerAuth('access-token')
@Controller('skills')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SkillsController {
  constructor(private readonly skillsService: SkillsService) {}

  @Get()
  @ApiOperation({
    summary: 'List skill catalog',
    description:
      'Authenticated users. Filterable by category and search keyword.',
  })
  @ApiOkResponse({ description: 'Skills catalog retrieved.' })
  @ApiAuthErrors(false)
  list(@Query() query: ListSkillsQueryDto) {
    return this.skillsService.list(query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get skill details by ID',
    description: 'Authenticated users.',
  })
  @ApiParam({ name: 'id', description: 'Skill ID (UUID)' })
  @ApiOkResponse({ description: 'Skill details.' })
  @ApiNotFoundError('Skill not found.')
  @ApiAuthErrors(false)
  findById(@Param('id') id: string) {
    return this.skillsService.findById(id);
  }

  @Post()
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.INTERNSHIPS)
  @ApiOperation({
    summary: 'Create a catalog skill',
    description: 'Role: ADMIN (Permission: INTERNSHIPS).',
  })
  @ApiCreatedResponse({ description: 'Skill created.' })
  @ApiValidationErrorResponse()
  @ApiConflictError('Skill already exists.')
  @ApiAuthErrors()
  create(@Body() dto: CreateSkillDto) {
    return this.skillsService.create(dto);
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.INTERNSHIPS)
  @ApiOperation({
    summary: 'Update a catalog skill',
    description: 'Role: ADMIN (Permission: INTERNSHIPS).',
  })
  @ApiParam({ name: 'id', description: 'Skill ID (UUID)' })
  @ApiOkResponse({ description: 'Skill updated.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Skill not found.')
  @ApiAuthErrors()
  update(@Param('id') id: string, @Body() dto: UpdateSkillDto) {
    return this.skillsService.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @RequirePermission(AdminPermission.INTERNSHIPS)
  @ApiOperation({
    summary: 'Delete a catalog skill',
    description: 'Role: ADMIN (Permission: INTERNSHIPS).',
  })
  @ApiParam({ name: 'id', description: 'Skill ID (UUID)' })
  @ApiOkResponse({ description: 'Skill deleted.' })
  @ApiNotFoundError('Skill not found.')
  @ApiAuthErrors()
  remove(@Param('id') id: string) {
    return this.skillsService.remove(id);
  }
}
