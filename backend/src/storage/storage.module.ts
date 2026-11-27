import { Module } from '@nestjs/common';
import { LocalStorageService } from './local-storage.service.js';
import { REPORT_STORAGE } from './storage.interface.js';
@Module({providers:[LocalStorageService,{provide:REPORT_STORAGE,useExisting:LocalStorageService}],exports:[REPORT_STORAGE]})
export class StorageModule {}
