import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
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
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import {
  ApiAuthErrors,
  ApiConflictError,
  ApiNotFoundError,
  ApiValidationErrorResponse,
} from '../common/swagger/swagger.decorators';
import { Role } from '../generated/prisma/client';
import { CreateMajorDto } from './dto/create-major.dto';
import { ListMajorOptionsQueryDto } from './dto/list-major-options-query.dto';
import { ListMajorsQueryDto } from './dto/list-majors-query.dto';
import { UpdateMajorActiveDto } from './dto/update-major-active.dto';
import { UpdateMajorDto } from './dto/update-major.dto';
import { MajorsService } from './majors.service';

@ApiTags('Majors')
@ApiBearerAuth('access-token')
@Controller('majors')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MajorsController {
  constructor(private readonly majorsService: MajorsService) {}

  @Get('options')
  @ApiOperation({
    summary: 'List active major dropdown options',
    description: 'Authenticated users. Optionally filterable by facultyId.',
  })
  @ApiOkResponse({ description: 'Major options retrieved.' })
  @ApiAuthErrors(false)
  listOptions(@Query() query: ListMajorOptionsQueryDto) {
    return this.majorsService.listOptions(query);
  }

  @Get()
  @ApiOperation({
    summary: 'List majors',
    description:
      'Authenticated users. Supports pagination, search, and faculty filtering.',
  })
  @ApiOkResponse({ description: 'Paginated list of majors.' })
  @ApiAuthErrors(false)
  list(@Query() query: ListMajorsQueryDto) {
    return this.majorsService.list(query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get major by ID',
    description: 'Authenticated users.',
  })
  @ApiParam({ name: 'id', description: 'Major ID (UUID)' })
  @ApiOkResponse({ description: 'Major details.' })
  @ApiNotFoundError('Major not found.')
  @ApiAuthErrors(false)
  findById(@Param('id') id: string) {
    return this.majorsService.findById(id);
  }

  @Post()
  @Roles(Role.ADMIN)
  @ApiOperation({
    summary: 'Create a major',
    description: 'Role: ADMIN.',
  })
  @ApiCreatedResponse({ description: 'Major created.' })
  @ApiValidationErrorResponse()
  @ApiConflictError('Major code or name already exists.')
  @ApiAuthErrors()
  create(@Body() dto: CreateMajorDto, @CurrentUser() user: AuthUser) {
    return this.majorsService.create(dto, user.id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({
    summary: 'Update a major',
    description: 'Role: ADMIN.',
  })
  @ApiParam({ name: 'id', description: 'Major ID (UUID)' })
  @ApiOkResponse({ description: 'Major updated.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Major not found.')
  @ApiAuthErrors()
  update(
    @Param('id') id: string,
    @Body() dto: UpdateMajorDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.majorsService.update(id, dto, user.id);
  }

  @Patch(':id/active')
  @Roles(Role.ADMIN)
  @ApiOperation({
    summary: 'Activate or deactivate a major',
    description: 'Role: ADMIN.',
  })
  @ApiParam({ name: 'id', description: 'Major ID (UUID)' })
  @ApiOkResponse({ description: 'Major active flag updated.' })
  @ApiNotFoundError('Major not found.')
  @ApiAuthErrors()
  updateActive(
    @Param('id') id: string,
    @Body() dto: UpdateMajorActiveDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.majorsService.updateActive(id, dto.isActive, user.id);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Delete a major',
    description: 'Role: ADMIN.',
  })
  @ApiParam({ name: 'id', description: 'Major ID (UUID)' })
  @ApiOkResponse({ description: 'Major deleted.' })
  @ApiNotFoundError('Major not found.')
  @ApiAuthErrors()
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.majorsService.remove(id, user.id);
  }
}
