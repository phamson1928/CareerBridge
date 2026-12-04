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
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { SuperAdminOnly } from '../common/decorators/admin-permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import {
  ApiAuthErrors,
  ApiConflictError,
  ApiNotFoundError,
  ApiValidationErrorResponse,
} from '../common/swagger/swagger.decorators';
import { Role } from '../generated/prisma/client';
import { CreateUserDto } from './dto/create-user.dto';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';

@ApiTags('Users (Admin)')
@ApiBearerAuth('access-token')
@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@SuperAdminOnly()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiOperation({
    summary: 'List all platform users',
    description:
      'Super Admin only. Supports pagination, search, role, and status filtering.',
  })
  @ApiOkResponse({ description: 'Paginated list of users.' })
  @ApiValidationErrorResponse()
  @ApiAuthErrors()
  findAll(@Query() query: ListUsersQueryDto) {
    return this.usersService.findAll(query);
  }

  @Post()
  @ApiOperation({
    summary: 'Create a new user account',
    description:
      'Super Admin only. Creates an account with specified role, status, and optional sub-admin permissions.',
  })
  @ApiCreatedResponse({ description: 'User created successfully.' })
  @ApiValidationErrorResponse()
  @ApiConflictError('Email already exists.')
  @ApiAuthErrors()
  create(@Body() dto: CreateUserDto, @CurrentUser('id') currentUserId: string) {
    return this.usersService.create(dto, currentUserId);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get user details by ID',
    description: 'Super Admin only.',
  })
  @ApiParam({ name: 'id', description: 'User ID (UUID)' })
  @ApiOkResponse({ description: 'User account details.' })
  @ApiNotFoundError('User not found.')
  @ApiAuthErrors()
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update user status, role, or permissions',
    description: 'Super Admin only.',
  })
  @ApiParam({ name: 'id', description: 'User ID (UUID)' })
  @ApiOkResponse({ description: 'User updated successfully.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('User not found.')
  @ApiAuthErrors()
  update(
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
    @CurrentUser('id') currentUserId: string,
  ) {
    return this.usersService.update(id, dto, currentUserId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Delete a user account',
    description: 'Super Admin only.',
  })
  @ApiParam({ name: 'id', description: 'User ID (UUID)' })
  @ApiOkResponse({ description: 'User deleted successfully.' })
  @ApiNotFoundError('User not found.')
  @ApiAuthErrors()
  remove(@Param('id') id: string, @CurrentUser('id') currentUserId: string) {
    return this.usersService.remove(id, currentUserId);
  }
}
