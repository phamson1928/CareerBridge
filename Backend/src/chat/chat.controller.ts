import {
  Body,
  Controller,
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
import type { AuthUser } from '../auth/types/auth-user.type';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import {
  ApiAuthErrors,
  ApiNotFoundError,
  ApiValidationErrorResponse,
} from '../common/swagger/swagger.decorators';
import { ChatService } from './chat.service';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { ListConversationsQueryDto } from './dto/list-conversations-query.dto';
import { CreateMessageDto } from './dto/create-message.dto';
import { ListMessagesQueryDto } from './dto/list-messages-query.dto';

@ApiTags('Chat & Messaging')
@ApiBearerAuth('access-token')
@Controller('conversations')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Get()
  @ApiOperation({
    summary: 'List conversations for current user',
    description: 'Authenticated users (Student, Company, Lecturer).',
  })
  @ApiOkResponse({ description: 'Paginated conversations list.' })
  @ApiAuthErrors(false)
  list(
    @CurrentUser() user: AuthUser,
    @Query() query: ListConversationsQueryDto,
  ) {
    return this.chat.list(user, query);
  }

  @Post()
  @ApiOperation({
    summary: 'Start or retrieve a conversation for an application or placement',
    description: 'Authenticated participants.',
  })
  @ApiCreatedResponse({ description: 'Conversation created or retrieved.' })
  @ApiValidationErrorResponse()
  @ApiAuthErrors()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateConversationDto) {
    return this.chat.create(user, dto);
  }

  @Get('unread-count')
  @ApiOperation({
    summary: 'Get total unread chat messages count',
    description: 'Authenticated users.',
  })
  @ApiOkResponse({ description: 'Unread message count.' })
  @ApiAuthErrors(false)
  unreadCount(@CurrentUser() user: AuthUser) {
    return this.chat.countUnreadMessages(user);
  }

  @Get(':id/messages')
  @ApiOperation({
    summary: 'List messages inside a conversation',
    description: 'Authenticated conversation participants.',
  })
  @ApiParam({ name: 'id', description: 'Conversation ID (UUID)' })
  @ApiOkResponse({ description: 'Paginated messages.' })
  @ApiNotFoundError('Conversation not found.')
  @ApiAuthErrors()
  listMessages(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Query() query: ListMessagesQueryDto,
  ) {
    return this.chat.listMessages(user, id, query);
  }

  @Post(':id/messages')
  @ApiOperation({
    summary: 'Send a message in a conversation',
    description:
      'Authenticated conversation participants. Pushes real-time Socket.IO event to recipients.',
  })
  @ApiParam({ name: 'id', description: 'Conversation ID (UUID)' })
  @ApiCreatedResponse({ description: 'Message sent.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('Conversation not found.')
  @ApiAuthErrors()
  createMessage(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: CreateMessageDto,
  ) {
    return this.chat.createMessage(user, id, dto.content);
  }

  @Patch(':id/messages/read')
  @ApiOperation({
    summary: 'Mark conversation messages as read',
    description: 'Authenticated conversation participants.',
  })
  @ApiParam({ name: 'id', description: 'Conversation ID (UUID)' })
  @ApiOkResponse({ description: 'Messages marked as read.' })
  @ApiNotFoundError('Conversation not found.')
  @ApiAuthErrors()
  markMessagesRead(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.chat.markMessagesRead(user, id);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get conversation metadata by ID',
    description: 'Authenticated conversation participants.',
  })
  @ApiParam({ name: 'id', description: 'Conversation ID (UUID)' })
  @ApiOkResponse({ description: 'Conversation details.' })
  @ApiNotFoundError('Conversation not found.')
  @ApiAuthErrors()
  findOne(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.chat.findOne(user, id);
  }
}
