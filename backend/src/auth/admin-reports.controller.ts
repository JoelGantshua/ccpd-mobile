import { Controller, Get, Header, GoneException, UseGuards } from '@nestjs/common';
import { JwtAccessGuard } from './jwt-access.guard.js';
import { AdminGuard } from './admin.guard.js';
@Controller('admin/reports')
@UseGuards(JwtAccessGuard, AdminGuard)
export class AdminReportsController {
 @Get('excel')
 @Header('Cache-Control','private, no-store')
 @Header('X-Content-Type-Options','nosniff')
 excel(): never {
  throw new GoneException('Utiliser POST /admin/reports/jobs');
 }
}
