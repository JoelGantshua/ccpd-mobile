
import {
    Controller,
    Body,
    ForbiddenException,
    Get,
    Param,
    ParseUUIDPipe,
    Patch,
    Req,
    UseGuards,
  } from '@nestjs/common';
  
  import { JwtAccessGuard } from './jwt-access.guard.js';
  import { AdminMembersService } from './admin-members.service.js';
  
  import { IsString, Length } from 'class-validator';
  class AccountReasonDto {
    @IsString()
    @Length(5, 1000)
    reason!: string;
  }

  type AdminRequest = {
    user: {
      id: string;
      role: string;
      provinceId: string | null;
    };
  };
  
  @Controller('admin/members')
  @UseGuards(JwtAccessGuard)
  export class AdminMembersController {
    constructor(
      private readonly adminMembers: AdminMembersService,
    ) {}
  
    private requireAdmin(request: AdminRequest) {
      if (request.user.role !== 'ADMIN') {
        throw new ForbiddenException(
          'Accès réservé aux administrateurs',
        );
      }
    }
  
    @Get('pending')
    async pending(@Req() request: AdminRequest) {
      this.requireAdmin(request);
  
      return this.adminMembers.findPending();
    }
  
    @Patch(':id/approve')
    async approve(
      @Req() request: AdminRequest,
      @Param('id', new ParseUUIDPipe({ version: '4' }))
      id: string,
      @Body() dto: AccountReasonDto,
    ) {
      this.requireAdmin(request);
  
      return this.adminMembers.approveMember(id, request.user.id, dto.reason);
    }
      @Patch(':id/suspend')
    async suspend(@Req() request: AdminRequest, @Param('id', new ParseUUIDPipe({version:'4'})) id: string, @Body() dto: AccountReasonDto) {
      this.requireAdmin(request);
      return this.adminMembers.change(id, request.user.id, 'SUSPEND', dto.reason);
    }
    @Patch(':id/block')
    async block(@Req() request: AdminRequest, @Param('id', new ParseUUIDPipe({version:'4'})) id: string, @Body() dto: AccountReasonDto) {
      this.requireAdmin(request);
      return this.adminMembers.change(id, request.user.id, 'BLOCK', dto.reason);
    }
    @Patch(':id/reactivate')
    async reactivate(@Req() request: AdminRequest, @Param('id', new ParseUUIDPipe({version:'4'})) id: string, @Body() dto: AccountReasonDto) {
      this.requireAdmin(request);
      return this.adminMembers.change(id, request.user.id, 'REACTIVATE', dto.reason);
    }
    @Patch(':id/revoke-sessions')
    async revoke_sessions(@Req() request: AdminRequest, @Param('id', new ParseUUIDPipe({version:'4'})) id: string, @Body() dto: AccountReasonDto) {
      this.requireAdmin(request);
      return this.adminMembers.change(id, request.user.id, 'REVOKE_SESSIONS', dto.reason);
    }
    @Get(':id/audit')
    async history(@Req() request: AdminRequest, @Param('id', new ParseUUIDPipe({version:'4'})) id: string) {
      this.requireAdmin(request);
      return this.adminMembers.history(id);
    }
  }
