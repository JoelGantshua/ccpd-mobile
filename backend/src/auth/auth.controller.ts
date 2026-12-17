import { PasswordResetService } from './password-reset.service.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';

import {
    Body,
    Controller,
    Get,
    HttpCode,
    HttpStatus,
    Post,
    Req,
    UseGuards,
  } from '@nestjs/common';
  
  import { Throttle } from '@nestjs/throttler';
  
  import { EmailOutboxService } from './email-outbox.service.js';
  import { LoginService } from './login.service.js';
  import { SessionService } from './session.service.js';
  import { JwtAccessGuard } from './jwt-access.guard.js';
  
  import { EmailVerificationService } from './email-verification.service.js';
  
  import { RegisterDto } from './dto/register.dto.js';
  import { VerifyEmailDto } from './dto/verify-email.dto.js';
  import { ResendVerificationDto } from './dto/resend-verification.dto.js';
  import { LoginDto } from './dto/login.dto.js';
  import { RefreshTokenDto } from './dto/refresh-token.dto.js';
  
  type AuthenticatedRequest = {
    user: {
      id: string;
      fullName: string;
      email: string;
      role: string;
      provinceId: string | null;
    };
  };
  
  @Controller('auth')
  export class AuthController {
    constructor(
      private readonly emailOutboxService: EmailOutboxService,
      private readonly emailVerificationService: EmailVerificationService,
      private readonly loginService: LoginService,
      private readonly sessionService: SessionService,
      private readonly passwordResetService: PasswordResetService,
    ) {}
  
    @Post('register')
    @HttpCode(HttpStatus.ACCEPTED)
    @Throttle({ default: { limit: 3, ttl: 60_000 } })
    async register(@Body() dto: RegisterDto) {
      await this.emailOutboxService.registerMember(dto);

      return {
        message: 'Inscription enregistree. Verifiez votre messagerie.',
        requiresEmailVerification: true,
        requiresAdminApproval: false,
      };
    }
  
    @Post('verify-email')
    @HttpCode(HttpStatus.OK)
    @Throttle({ default: { limit: 5, ttl: 60_000 } })
    async verifyEmail(@Body() dto: VerifyEmailDto) {
      return this.emailVerificationService.consumeToken(
        dto.email,
        dto.code,
      );
    }
  
    @Post('resend-verification')
    @HttpCode(HttpStatus.ACCEPTED)
    @Throttle({ default: { limit: 3, ttl: 60_000 } })
    async resendVerification(
      @Body() dto: ResendVerificationDto,
    ) {
      await this.emailOutboxService.resend(dto.email);
      return {
        message: 'Si ce compte necessite une verification, un e-mail pourra etre envoye.',
      };
    }
  
    @Post('forgot-password')
    @HttpCode(HttpStatus.ACCEPTED)
    @Throttle({ default: { limit: 3, ttl: 60000 } })
    async forgotPassword(@Body() dto: ResendVerificationDto) { return this.passwordResetService.request(dto.email); }
    @Post('reset-password')
    @HttpCode(HttpStatus.OK)
    @Throttle({ default: { limit: 5, ttl: 60000 } })
    async resetPassword(@Body() dto: ResetPasswordDto) { return this.passwordResetService.reset(dto.email,dto.code,dto.password); }
    @Post('login')
    @HttpCode(HttpStatus.OK)
    @Throttle({ default: { limit: 5, ttl: 60_000 } })
    async login(@Body() dto: LoginDto) {
      const { passwordHash, ...result } = await this.loginService.login(dto);
  
      const session = await this.sessionService.createSession(
        result.user.id, passwordHash,
      );
  
      return {
        ...result,
        accessToken: session.accessToken,
        refreshToken: session.refreshToken,
      };
    }
  
    @Post('refresh')
    @HttpCode(HttpStatus.OK)
    @Throttle({ default: { limit: 10, ttl: 60_000 } })
    async refresh(@Body() dto: RefreshTokenDto) {
      return this.sessionService.refresh(dto.refreshToken);
    }
  
    @Post('logout')
    @HttpCode(HttpStatus.OK)
    @UseGuards(JwtAccessGuard)
    async logout(
      @Req() request: AuthenticatedRequest,
      @Body() dto: RefreshTokenDto,
    ) {
      return this.sessionService.logout(
        request.user.id,
        dto.refreshToken,
      );
    }
  
    @Post('logout-all')
    @HttpCode(HttpStatus.OK)
    @UseGuards(JwtAccessGuard)
    async logoutAll(@Req() request: AuthenticatedRequest) {
      return this.sessionService.logoutAll(request.user.id);
    }
  
    @Get('me')
    @UseGuards(JwtAccessGuard)
    async me(@Req() request: AuthenticatedRequest) {
      return request.user;
    }
  }
  
