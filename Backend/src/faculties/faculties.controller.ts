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
import { CreateFacultyDto } from './dto/create-faculty.dto';
import { ListFacultiesQueryDto } from './dto/list-faculties-query.dto';
import { ListFacultyOptionsQueryDto } from './dto/list-faculty-options-query.dto';
import { UpdateFacultyActiveDto } from './dto/update-faculty-active.dto';
import { UpdateFacultyDto } from './dto/update-faculty.dto';
import { FacultiesService } from './faculties.service';

@ApiTags('Faculties')
@ApiBearerAuth('access-token')
@Controller('faculties')
@UseGuards(JwtAuthGuard, RolesGuard)
export class FacultiesController {
  constructor(private readonly facultiesService: FacultiesService) {}

  @Get('options')
  @ApiOperation({
    summary: 'List active faculty dropdown options',
    description:
      'Authenticated users. Returns lightweight faculty options for selectors.',
  })
  @ApiOkResponse({ description: 'Faculty options retrieved.' })
  @ApiAuthErrors(false)
  listOptions(@Query() query: ListFacultyOptionsQueryDto) {
    return this.facultiesService.listOptions(query);
  }

  @Get()
  @ApiOperation({
    summary: 'List faculties',
    description:
      'Authenticated users. Supports pagination, search, and active status filtering.',
  })
  @ApiOkResponse({ description: 'Paginated list of faculties.' })
  @ApiAuthErrors(false)
  list(@Query() query: ListFacultiesQueryDto) {
    return this.facultiesService.list(query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get faculty by ID',
    description: 'Authenticated users.',
  })
  @ApiParam({ name: 'id', description: 'Faculty ID (UUID)' })
  @ApiOkResponse({ description: 'Faculty details.' })
  @ApiNotFoundError('Faculty not found.')
  @ApiAuthErrors(false)
  findById(@Param('id') id: string) {
    return this.facultiesService.findById(id);
  }

  @Post()
  @Roles(Role.ADMIN)
  @ApiOperation({
    summary: 'Create a faculty',
    description: 'Role: ADMIN.',
  })
  @ApiCreatedResponse({ description: 'Faculty created.' })
  @ApiValidationErrorResponse()
  @ApiConflictError('Faculty code or name already exists.')
  @ApiAuthErrors()
  create(@Body() dto: CreateFacultyDto, @CurrentUser() user: AuthUser) {
    return this.facultiesService.create(dto, user.id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  @ApiOperation({
    summary: 'Update a faculty',
    description: 'Role: ADMIN.',
  })
  @ApiParam({ name: 'id', description: 'Faculty ID (UUID)' })
  @ApiOkResponse({ description: 'Faculty updated.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Faculty not found.')
  @ApiAuthErrors()
  update(
    @Param('id') id: string,
    @Body() dto: UpdateFacultyDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.facultiesService.update(id, dto, user.id);
  }

  @Patch(':id/active')
  @Roles(Role.ADMIN)
  @ApiOperation({
    summary: 'Activate or deactivate a faculty',
    description: 'Role: ADMIN.',
  })
  @ApiParam({ name: 'id', description: 'Faculty ID (UUID)' })
  @ApiOkResponse({ description: 'Faculty active flag updated.' })
  @ApiNotFoundError('Faculty not found.')
  @ApiAuthErrors()
  updateActive(
    @Param('id') id: string,
    @Body() dto: UpdateFacultyActiveDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.facultiesService.updateActive(id, dto.isActive, user.id);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Delete a faculty',
    description: 'Role: ADMIN.',
  })
  @ApiParam({ name: 'id', description: 'Faculty ID (UUID)' })
  @ApiOkResponse({ description: 'Faculty deleted.' })
  @ApiNotFoundError('Faculty not found.')
  @ApiAuthErrors()
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.facultiesService.remove(id, user.id);
  }
}
