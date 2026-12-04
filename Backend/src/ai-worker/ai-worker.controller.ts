import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiProduces,
  ApiQuery,
  ApiSecurity,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { AiWorkerService } from './ai-worker.service';
import { AiWorkerAuthGuard } from './guards/ai-worker-auth.guard';
import { CurrentAiWorker } from './decorators/current-ai-worker.decorator';
import type { AuthenticatedAiWorker } from './guards/ai-worker-auth.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import {
  ApiAuthErrors,
  ApiNotFoundError,
  ApiValidationErrorResponse,
} from '../common/swagger/swagger.decorators';
import type { AuthUser } from '../auth/types/auth-user.type';
import { Role } from '../generated/prisma/client';
import { CreateAiWorkerDto } from './dto/create-ai-worker.dto';
import { CompleteAiScanJobDto } from './dto/complete-ai-scan-job.dto';
import { FailAiScanJobDto } from './dto/fail-ai-scan-job.dto';
import { AiWorkerHeartbeatDto } from './dto/ai-worker-heartbeat.dto';
import { UpdateAiScanSettingsDto } from './dto/update-ai-scan-settings.dto';

@ApiTags('AI CV Scanner Worker')
@Controller('ai-worker')
export class AiWorkerController {
  constructor(
    private readonly aiWorkerService: AiWorkerService,
    private readonly configService: ConfigService,
  ) {}

  // ==========================================
  // WORKER CLIENT ENDPOINTS
  // ==========================================

  @Get('jobs/poll')
  @UseGuards(AiWorkerAuthGuard)
  @ApiSecurity('worker-token')
  @ApiOperation({
    summary: 'Poll next pending AI CV screening job',
    description:
      'Auth: Worker token (X-Worker-Token). Atomically claims a queued CV scan job for the company and returns internship rubric + signed CV download URL.',
  })
  @ApiOkResponse({ description: 'Job payload or { hasJob: false }.' })
  @ApiAuthErrors()
  pollJob(@CurrentAiWorker() worker: AuthenticatedAiWorker) {
    return this.aiWorkerService.pollJob(worker);
  }

  @Post('jobs/:id/complete')
  @UseGuards(AiWorkerAuthGuard)
  @ApiSecurity('worker-token')
  @ApiOperation({
    summary: 'Submit AI CV screening results for a claimed job',
    description:
      'Auth: Worker token (X-Worker-Token). Stores match score, strengths, gaps, summary, and marks the scan COMPLETED.',
  })
  @ApiParam({ name: 'id', description: 'AI scan job ID (UUID)' })
  @ApiCreatedResponse({ description: 'Job result recorded.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('AI scan job not found.')
  @ApiAuthErrors()
  completeJob(
    @Param('id') id: string,
    @Body() dto: CompleteAiScanJobDto,
    @CurrentAiWorker() worker: AuthenticatedAiWorker,
  ) {
    return this.aiWorkerService.completeJob(worker, id, dto);
  }

  @Post('jobs/:id/fail')
  @UseGuards(AiWorkerAuthGuard)
  @ApiSecurity('worker-token')
  @ApiOperation({
    summary: 'Report AI CV screening job failure',
    description:
      'Auth: Worker token (X-Worker-Token). Records failure reason and requeues or marks FAILED based on retry attempts.',
  })
  @ApiParam({ name: 'id', description: 'AI scan job ID (UUID)' })
  @ApiCreatedResponse({ description: 'Job failure recorded.' })
  @ApiValidationErrorResponse()
  @ApiNotFoundError('AI scan job not found.')
  @ApiAuthErrors()
  failJob(
    @Param('id') id: string,
    @Body() dto: FailAiScanJobDto,
    @CurrentAiWorker() worker: AuthenticatedAiWorker,
  ) {
    return this.aiWorkerService.failJob(worker, id, dto);
  }

  @Post('heartbeat')
  @UseGuards(AiWorkerAuthGuard)
  @ApiSecurity('worker-token')
  @ApiOperation({
    summary: 'Send worker health heartbeat',
    description:
      'Auth: Worker token (X-Worker-Token). Updates worker lastSeenAt timestamp and active LLM model metadata.',
  })
  @ApiCreatedResponse({ description: 'Heartbeat acknowledged.' })
  @ApiAuthErrors()
  heartbeat(
    @Body() dto: AiWorkerHeartbeatDto,
    @CurrentAiWorker() worker: AuthenticatedAiWorker,
  ) {
    return this.aiWorkerService.heartbeat(worker, dto);
  }

  // ==========================================
  // COMPANY PORTAL MANAGEMENT ENDPOINTS
  // ==========================================

  @Get('workers')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.COMPANY)
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'List company AI CV scanner workers & settings',
    description: 'Role: COMPANY.',
  })
  @ApiOkResponse({
    description: 'Registered workers and autoAiScanEnabled flag.',
  })
  @ApiAuthErrors()
  listWorkers(@CurrentUser() user: AuthUser) {
    return this.aiWorkerService.listCompanyWorkers(user.id);
  }

  @Post('workers')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.COMPANY)
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Register a new on-premise AI CV scanner worker',
    description:
      'Role: COMPANY. Issues a one-time plain-text worker token (stored hashed in DB).',
  })
  @ApiCreatedResponse({
    description: 'Worker registered with generated token.',
  })
  @ApiValidationErrorResponse()
  @ApiAuthErrors()
  createWorker(@Body() dto: CreateAiWorkerDto, @CurrentUser() user: AuthUser) {
    return this.aiWorkerService.createCompanyWorker(user.id, dto);
  }

  @Delete('workers/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.COMPANY)
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Revoke and delete a registered AI worker',
    description: 'Role: COMPANY.',
  })
  @ApiParam({ name: 'id', description: 'AI Worker ID (UUID)' })
  @ApiOkResponse({ description: 'Worker deleted.' })
  @ApiNotFoundError('Worker not found.')
  @ApiAuthErrors()
  deleteWorker(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.aiWorkerService.deleteCompanyWorker(user.id, id);
  }

  @Patch('settings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.COMPANY)
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Toggle automatic AI CV scanning for new applications',
    description: 'Role: COMPANY.',
  })
  @ApiOkResponse({ description: 'AI scan settings updated.' })
  @ApiValidationErrorResponse()
  @ApiAuthErrors()
  updateSettings(
    @Body() dto: UpdateAiScanSettingsDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.aiWorkerService.updateScanSettings(user.id, dto);
  }

  @Post('applications/:id/rescan')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.COMPANY)
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Enqueue or re-run AI CV scan for an application',
    description: 'Role: COMPANY.',
  })
  @ApiParam({ name: 'id', description: 'Application ID (UUID)' })
  @ApiCreatedResponse({ description: 'AI scan job queued.' })
  @ApiNotFoundError('Application not found.')
  @ApiAuthErrors()
  rescanApplication(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.aiWorkerService.rescanApplication(user.id, id);
  }

  @Get('download-client')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.COMPANY)
  @ApiBearerAuth('access-token')
  @ApiProduces('application/zip')
  @ApiOperation({
    summary: 'Download pre-configured AI Worker client ZIP package',
    description:
      'Role: COMPANY. Packages ai-worker-client source with a pre-filled .env and start script.',
  })
  @ApiQuery({ name: 'token', required: false, description: 'Worker API token' })
  @ApiQuery({
    name: 'workerName',
    required: false,
    description: 'Worker display name',
  })
  @ApiQuery({
    name: 'modelName',
    required: false,
    description: 'LLM model identifier',
  })
  @ApiQuery({
    name: 'engine',
    required: false,
    description: 'LLM provider engine (ollama | openai-compatible | mock)',
  })
  @ApiQuery({
    name: 'aiBaseUrl',
    required: false,
    description: 'Custom LLM base URL',
  })
  @ApiQuery({
    name: 'aiApiKey',
    required: false,
    description: 'Optional LLM API key',
  })
  @ApiOkResponse({ description: 'ZIP archive stream (application/zip).' })
  @ApiAuthErrors()
  async downloadClient(
    @Query('token') token: string,
    @Query('workerName') workerName: string,
    @Query('modelName') modelName: string,
    @Query('engine') engine: string,
    @Query('aiBaseUrl') aiBaseUrl: string,
    @Query('aiApiKey') aiApiKey: string,
    @Res() res: Response,
  ) {
    const result = await this.aiWorkerService.generateClientZipPackage({
      token,
      workerName,
      modelName,
      engine,
      backendUrl:
        this.configService.get<string>('BACKEND_PUBLIC_URL') || undefined,
      aiBaseUrl,
      aiApiKey,
    });

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${result.filename}"`,
    );
    res.send(result.buffer);
  }
}
