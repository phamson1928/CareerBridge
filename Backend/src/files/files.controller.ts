import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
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
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import {
  ApiAuthErrors,
  ApiNotFoundError,
  ApiValidationErrorResponse,
} from '../common/swagger/swagger.decorators';
import { CreateUploadUrlDto } from './dto/create-upload-url.dto';
import { FilesService } from './files.service';

@ApiTags('Files (Supabase Storage)')
@ApiBearerAuth('access-token')
@Controller('files')
@UseGuards(JwtAuthGuard)
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Post('upload-url')
  @ApiOperation({
    summary: 'Generate a pre-signed Supabase Storage upload URL',
    description:
      'Authenticated users. Creates a File metadata record and returns a short-lived signed upload URL (max 10 MB) for direct client-to-storage upload.',
  })
  @ApiCreatedResponse({
    description: 'File record and pre-signed uploadUrl generated.',
  })
  @ApiValidationErrorResponse()
  @ApiAuthErrors(false)
  createUploadUrl(
    @Body() dto: CreateUploadUrlDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.filesService.createUploadUrl(dto, user);
  }

  @Get(':id/download-url')
  @ApiOperation({
    summary: 'Generate a pre-signed Supabase Storage download URL',
    description:
      'Authenticated users (authorized by ownership, application/placement access, or admin role). Returns a temporary signed download URL.',
  })
  @ApiParam({ name: 'id', description: 'File ID (UUID)' })
  @ApiOkResponse({ description: 'Temporary signed downloadUrl generated.' })
  @ApiNotFoundError('File not found.')
  @ApiAuthErrors()
  createDownloadUrl(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.filesService.createDownloadUrl(id, user);
  }
}
