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
  ApiNotFoundError,
  ApiValidationErrorResponse,
} from '../common/swagger/swagger.decorators';
import { Role } from '../generated/prisma/client';
import { CreateInternshipFromTemplateDto } from './dto/create-internship-from-template.dto';
import { CreateInternshipTemplateDto } from './dto/create-internship-template.dto';
import { UpdateInternshipTemplateDto } from './dto/update-internship-template.dto';
import { InternshipTemplatesService } from './internship-templates.service';

@ApiTags('Internship Templates')
@ApiBearerAuth('access-token')
@Controller('internship-templates')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InternshipTemplatesController {
  constructor(private readonly templatesService: InternshipTemplatesService) {}

  @Get('me')
  @Roles(Role.COMPANY)
  @ApiOperation({
    summary: 'List my company internship templates',
    description: 'Role: COMPANY.',
  })
  @ApiOkResponse({ description: 'Templates retrieved.' })
  @ApiAuthErrors()
  listMine(@CurrentUser() user: AuthUser) {
    return this.templatesService.listMine(user.id);
  }

  @Get(':id')
  @Roles(Role.COMPANY)
  @ApiOperation({
    summary: 'Get internship template details',
    description: 'Role: COMPANY.',
  })
  @ApiParam({ name: 'id', description: 'Template ID (UUID)' })
  @ApiOkResponse({ description: 'Template details.' })
  @ApiNotFoundError('Template not found.')
  @ApiAuthErrors()
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.templatesService.findOne(id, user.id);
  }

  @Post()
  @Roles(Role.COMPANY)
  @ApiOperation({
    summary: 'Create an internship template',
    description: 'Role: COMPANY.',
  })
  @ApiCreatedResponse({ description: 'Template created.' })
  @ApiValidationErrorResponse()
  @ApiAuthErrors()
  create(
    @Body() dto: CreateInternshipTemplateDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.templatesService.create(user.id, dto);
  }

  @Patch(':id')
  @Roles(Role.COMPANY)
  @ApiOperation({
    summary: 'Update an internship template',
    description: 'Role: COMPANY.',
  })
  @ApiParam({ name: 'id', description: 'Template ID (UUID)' })
  @ApiOkResponse({ description: 'Template updated.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Template not found.')
  @ApiAuthErrors()
  update(
    @Param('id') id: string,
    @Body() dto: UpdateInternshipTemplateDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.templatesService.update(id, user.id, dto);
  }

  @Delete(':id')
  @Roles(Role.COMPANY)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Delete an internship template',
    description: 'Role: COMPANY.',
  })
  @ApiParam({ name: 'id', description: 'Template ID (UUID)' })
  @ApiOkResponse({ description: 'Template deleted.' })
  @ApiNotFoundError('Template not found.')
  @ApiAuthErrors()
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.templatesService.remove(id, user.id);
  }

  @Post(':id/create-internship')
  @Roles(Role.COMPANY)
  @ApiOperation({
    summary: 'Publish an internship posting from a template',
    description: 'Role: COMPANY.',
  })
  @ApiParam({ name: 'id', description: 'Template ID (UUID)' })
  @ApiCreatedResponse({ description: 'Internship created from template.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Template not found.')
  @ApiAuthErrors()
  createInternship(
    @Param('id') id: string,
    @Body() dto: CreateInternshipFromTemplateDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.templatesService.createInternship(id, user.id, dto);
  }
}
