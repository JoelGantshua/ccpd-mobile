import { Body, Controller, Get, Patch, Post, Req, UseGuards, ForbiddenException, HttpCode } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { JwtAccessGuard } from '../auth/jwt-access.guard.js';
import { MembersService } from './members.service.js';
import { UpdateMemberProfileDto } from './dto/update-member-profile.dto.js';
import { CreateMemberParticipationDto } from './dto/create-member-participation.dto.js';
type Request = { user: {id:string;role:string} };
@Controller('members/me')
@UseGuards(JwtAccessGuard)
export class MembersController {
 constructor(private readonly service: MembersService) {}
 private id(req:Request) { if(req.user.role !== 'MEMBRE') throw new ForbiddenException(); return req.user.id; }
 @Get('profile') profile(@Req() req:Request) { return this.service.profile(this.id(req)); }
 @Patch('profile') @Throttle({default:{limit:5,ttl:60000}}) update(@Req() req:Request,@Body() dto:UpdateMemberProfileDto) { return this.service.update(this.id(req),dto); }
 @Post('participations') @HttpCode(201) @Throttle({default:{limit:3,ttl:60000}}) create(@Req() req:Request,@Body() dto:CreateMemberParticipationDto) { return this.service.create(this.id(req),dto); }
 @Get('participations') history(@Req() req:Request) { return this.service.history(this.id(req)); }
}
