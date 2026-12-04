import {
  Controller,
  Delete,
  Get,
  Patch,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import {
  ApiAuthErrors,
  ApiNotFoundError,
} from '../common/swagger/swagger.decorators';
import type { AuthUser } from '../auth/types/auth-user.type';
import { GetNotificationsQueryDto } from './dto/get-notifications-query.dto';
import { NotificationsService } from './notifications.service';

@ApiTags('Notifications')
@ApiBearerAuth('access-token')
@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  @ApiOperation({
    summary: 'List in-app notifications for current user',
    description:
      'Authenticated users. Supports pagination and unread-only filtering.',
  })
  @ApiOkResponse({ description: 'Paginated notifications.' })
  @ApiAuthErrors(false)
  findMine(
    @CurrentUser() user: AuthUser,
    @Query() query: GetNotificationsQueryDto,
  ) {
    return this.notifications.findForUser(user.id, query);
  }

  @Get('unread-count')
  @ApiOperation({
    summary: 'Get unread notification count',
    description: 'Authenticated users.',
  })
  @ApiOkResponse({ description: 'Unread count.' })
  @ApiAuthErrors(false)
  unreadCount(@CurrentUser() user: AuthUser) {
    return this.notifications.countUnread(user.id);
  }

  @Patch('read-all')
  @ApiOperation({
    summary: 'Mark all notifications as read',
    description: 'Authenticated users.',
  })
  @ApiOkResponse({ description: 'All notifications marked as read.' })
  @ApiAuthErrors(false)
  markAllAsRead(@CurrentUser() user: AuthUser) {
    return this.notifications.markAllAsRead(user.id);
  }

  @Patch(':id/read')
  @ApiOperation({
    summary: 'Mark a notification as read',
    description: 'Authenticated users.',
  })
  @ApiParam({ name: 'id', description: 'Notification ID (UUID)' })
  @ApiOkResponse({ description: 'Notification marked as read.' })
  @ApiNotFoundError('Notification not found.')
  @ApiAuthErrors(false)
  markAsRead(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.notifications.markAsRead(user.id, id);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete a notification',
    description: 'Authenticated users.',
  })
  @ApiParam({ name: 'id', description: 'Notification ID (UUID)' })
  @ApiOkResponse({ description: 'Notification deleted.' })
  @ApiNotFoundError('Notification not found.')
  @ApiAuthErrors(false)
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.notifications.remove(user.id, id);
  }
}
