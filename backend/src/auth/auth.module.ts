import { PasswordResetService } from './password-reset.service.js';
import { EmailOutboxService } from './email-outbox.service.js';
import { StorageModule } from '../storage/storage.module.js';
import { QueuesModule } from '../queues/queues.module.js';
import { ReportJobsController } from './report-jobs.controller.js';
import { RedisModule } from '../redis/redis.module.js';

import { Module } from '@nestjs/common';

import { AdminReportsController } from './admin-reports.controller.js';

import { AdminReportsService } from './admin-reports.service.js';

import { AdminInstitutionController } from './admin-institution.controller.js';

import { AdminInstitutionService } from './admin-institution.service.js';

import { JwtModule } from '@nestjs/jwt';



import { AuthController } from './auth.controller.js';

import { VerificationPageController } from './verification-page.controller.js';

import { AuthService } from './auth.service.js';

import { LoginService } from './login.service.js';

import { SessionService } from './session.service.js';

import { JwtAccessGuard } from './jwt-access.guard.js';

import { AdminGuard } from './admin.guard.js';



import { UsersModule } from '../users/users.module.js';



import { EmailVerificationService } from './email-verification.service.js';

import { VerificationMailService } from './verification-mail.service.js';



import { AdminMembersController } from './admin-members.controller.js';

import { AdminMembersService } from './admin-members.service.js';

import { ProvincialMembersController } from './provincial-members.controller.js';

import { ProvincialMembersService } from './provincial-members.service.js';



import { PublicationsModule } from '../publications/publications.module.js';

import { AdminPublicationsController } from './admin-publications.controller.js';





@Module({

  imports: [

    RedisModule,
    StorageModule,
    QueuesModule,

    UsersModule,

    PublicationsModule,

    JwtModule.registerAsync({

      useFactory: () => {

        const secret = process.env.JWT_SECRET;



        if (

          !secret ||

          !/^[A-Za-z0-9+/]+={0,2}$/.test(secret) ||

          Buffer.from(secret, 'base64').length < 32

        ) {

          throw new Error('JWT_SECRET invalide');

        }



        return {

          secret,

          signOptions: {

            algorithm: 'HS256' as const,

            expiresIn: '15m' as const,

            issuer: 'ccpd-mobile-api',

            audience: 'ccpd-mobile',

          },

        };

      },

    }),

  ],

  controllers: [

    AuthController,

    VerificationPageController,

    AdminMembersController,

    ProvincialMembersController,

    AdminPublicationsController,

    AdminInstitutionController,

    AdminReportsController,
    ReportJobsController,

  ],

  providers: [
    PasswordResetService,

    AuthService,

    LoginService,

    SessionService,

    JwtAccessGuard,

    AdminGuard,

    EmailVerificationService,
    EmailOutboxService,

    VerificationMailService,

    AdminMembersService,

    AdminInstitutionService,

    AdminReportsService,

    ProvincialMembersService,

  ],



  exports: [JwtAccessGuard, JwtModule],

})

export class AuthModule {}

