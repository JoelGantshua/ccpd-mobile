import { Controller, Get, Header, GoneException } from '@nestjs/common';

@Controller('verification-email')
export class VerificationPageController {
  @Get()
  @Header('Cache-Control', 'no-store')
  page(): never {
    throw new GoneException('Utilisez le code de verification dans CCPD Mobile.');
  }
}
