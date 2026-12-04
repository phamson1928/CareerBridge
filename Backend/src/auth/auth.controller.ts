import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiBearerAuth,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import {
  ApiAuthErrors,
  ApiConflictError,
  ApiRateLimitError,
  ApiValidationErrorResponse,
} from '../common/swagger/swagger.decorators';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import {
  getClearRefreshCookieOptions,
  getRefreshCookieOptions,
  readCookie,
  REFRESH_COOKIE_NAME,
} from './utils/cookie-options.util';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ResendVerificationDto } from './dto/resend-verification.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Register a Student or Company account',
    description:
      'Public endpoint. Creates a pending account, hashes password with bcrypt, and sends an email verification link. Rate limit: 5 requests/minute.',
  })
  @ApiCreatedResponse({
    description: 'Registration succeeded; verification email dispatched.',
  })
  @ApiValidationErrorResponse()
  @ApiConflictError('Email is already registered.')
  @ApiRateLimitError()
  async register(@Body() dto: RegisterDto, @Req() request: Request) {
    const result = await this.authService.register(
      dto,
      this.getRequestMetadata(request),
    );

    return {
      email: result.email,
      verificationExpiresAt: result.verificationExpiresAt,
    };
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Authenticate and obtain JWT access token',
    description:
      'Public endpoint. Validates credentials, issues a short-lived JWT access token, and sets an HTTP-only refresh_token cookie. Rate limit: 5 requests/minute.',
  })
  @ApiOkResponse({
    description:
      'Authenticated successfully; returns user summary and accessToken.',
  })
  @ApiValidationErrorResponse()
  @ApiAuthErrors(true)
  @ApiRateLimitError()
  async login(
    @Body() dto: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.login(
      dto,
      this.getRequestMetadata(request),
    );
    response.cookie(
      REFRESH_COOKIE_NAME,
      result.refreshToken,
      getRefreshCookieOptions(this.config),
    );

    return {
      user: result.user,
      accessToken: result.accessToken,
      expiresIn: result.expiresIn,
    };
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiCookieAuth('refresh-cookie')
  @ApiOperation({
    summary: 'Rotate refresh token and issue a new JWT access token',
    description:
      'Reads HTTP-only refresh_token cookie, revokes the used token in a DB transaction, and issues a rotated refresh_token cookie + new accessToken. Rate limit: 10 requests/minute.',
  })
  @ApiOkResponse({
    description: 'New accessToken issued and refresh cookie rotated.',
  })
  @ApiAuthErrors(true)
  @ApiRateLimitError()
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.refresh(
      this.getRefreshToken(request),
      this.getRequestMetadata(request),
    );
    response.cookie(
      REFRESH_COOKIE_NAME,
      result.refreshToken,
      getRefreshCookieOptions(this.config),
    );

    return {
      accessToken: result.accessToken,
      expiresIn: result.expiresIn,
    };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiCookieAuth('refresh-cookie')
  @ApiOperation({
    summary: 'Revoke refresh token and clear session cookie',
    description:
      'Revokes the current refresh_token cookie if present and clears it.',
  })
  @ApiOkResponse({ description: 'Logged out successfully.' })
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.authService.logout(this.getRefreshToken(request));
    response.clearCookie(
      REFRESH_COOKIE_NAME,
      getClearRefreshCookieOptions(this.config),
    );
    return { loggedOut: true };
  }

  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify user email with token',
    description:
      'Consumes a one-time email verification token and activates the account.',
  })
  @ApiOkResponse({ description: 'Email verified successfully.' })
  @ApiValidationErrorResponse()
  @ApiAuthErrors(false)
  async verifyEmail(@Body() dto: VerifyEmailDto) {
    await this.authService.verifyEmail(dto.token);
    return { success: true, message: 'Email verified successfully' };
  }

  @Post('resend-verification')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 3, ttl: 15 * 60_000 } })
  @ApiOperation({
    summary: 'Resend email verification link',
    description:
      'Generates a new verification token if an unverified account exists. Rate limit: 3 requests/15 minutes.',
  })
  @ApiOkResponse({ description: 'Verification email resent if applicable.' })
  @ApiValidationErrorResponse()
  @ApiRateLimitError()
  async resendVerification(@Body() dto: ResendVerificationDto) {
    await this.authService.resendVerification(dto.email);
    return {
      message:
        'Nếu tài khoản chưa xác thực tồn tại, email xác thực mới đã được gửi.',
    };
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Request password reset email',
    description:
      'Dispatches a password reset token to the registered email if found. Rate limit: 5 requests/minute.',
  })
  @ApiOkResponse({
    description: 'Password reset instructions sent if email exists.',
  })
  @ApiValidationErrorResponse()
  @ApiRateLimitError()
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    await this.authService.forgotPassword(dto.email);
    return {
      message: 'Nếu email tồn tại, hướng dẫn đặt lại mật khẩu đã được gửi.',
    };
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Reset password using recovery token',
    description:
      'Validates reset token, updates password hash, and revokes active refresh tokens. Rate limit: 5 requests/minute.',
  })
  @ApiOkResponse({ description: 'Password reset successfully.' })
  @ApiValidationErrorResponse()
  @ApiAuthErrors(false)
  @ApiRateLimitError()
  async resetPassword(@Body() dto: ResetPasswordDto) {
    await this.authService.resetPassword(dto.token, dto.password);
    return { message: 'Mật khẩu đã được đặt lại thành công.' };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Get authenticated user account',
    description:
      'Requires valid JWT access token. Returns current user identity, role, and permissions.',
  })
  @ApiOkResponse({ description: 'Current authenticated user profile.' })
  @ApiAuthErrors(false)
  getCurrentUser(@CurrentUser('id') userId: string) {
    return this.authService.getCurrentUser(userId);
  }

  private getRefreshToken(request: Request): string | undefined {
    return readCookie(request.headers.cookie, REFRESH_COOKIE_NAME);
  }

  private getRequestMetadata(request: Request) {
    return {
      userAgent: request.get('user-agent'),
      ipAddress: request.ip,
    };
  }
}
