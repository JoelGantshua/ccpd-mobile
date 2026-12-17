import type { Readable } from 'node:stream';
export const REPORT_STORAGE = Symbol('REPORT_STORAGE');
export interface ReportStorage {
  save(id: string, source: Readable): Promise<number>;
  open(id: string): Promise<Readable>;
  remove(id: string): Promise<void>;
}
