import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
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
  ApiConflictError,
  ApiNotFoundError,
  ApiValidationErrorResponse,
} from '../common/swagger/swagger.decorators';
import { Role } from '../generated/prisma/client';
import { CreateLecturerProfileDto } from './dto/create-lecturer-profile.dto';
import { UpdateLecturerProfileDto } from './dto/update-lecturer-profile.dto';
import { LecturersService } from './lecturers.service';

@ApiTags('Lecturers')
@ApiBearerAuth('access-token')
@Controller('lecturers')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.LECTURER)
export class LecturersController {
  constructor(private readonly lecturersService: LecturersService) {}

  @Get('me')
  @ApiOperation({
    summary: 'Get my lecturer profile',
    description: 'Role: LECTURER.',
  })
  @ApiOkResponse({ description: 'Lecturer profile retrieved.' })
  @ApiNotFoundError('Lecturer profile not found.')
  @ApiAuthErrors()
  findMyProfile(@CurrentUser() user: AuthUser) {
    return this.lecturersService.findByUserId(user.id);
  }

  @Post('me')
  @ApiOperation({
    summary: 'Create my lecturer profile',
    description: 'Role: LECTURER.',
  })
  @ApiCreatedResponse({ description: 'Lecturer profile created.' })
  @ApiValidationErrorResponse()
  @ApiConflictError('Lecturer profile already exists.')
  @ApiAuthErrors()
  createMyProfile(
    @Body() dto: CreateLecturerProfileDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.lecturersService.create(user.id, dto);
  }

  @Patch('me')
  @ApiOperation({
    summary: 'Update my lecturer profile',
    description: 'Role: LECTURER.',
  })
  @ApiOkResponse({ description: 'Lecturer profile updated.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Lecturer profile not found.')
  @ApiAuthErrors()
  updateMyProfile(
    @Body() dto: UpdateLecturerProfileDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.lecturersService.updateByUserId(user.id, dto);
  }

  @Delete('me')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Delete my lecturer profile',
    description: 'Role: LECTURER.',
  })
  @ApiOkResponse({ description: 'Lecturer profile deleted.' })
  @ApiNotFoundError('Lecturer profile not found.')
  @ApiAuthErrors()
  removeMyProfile(@CurrentUser() user: AuthUser) {
    return this.lecturersService.removeByUserId(user.id);
  }
}
