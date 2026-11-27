import { Injectable } from '@nestjs/common';
import { open, link, unlink, lstat, realpath, readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { Transform, type Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReportStorage } from './storage.interface.js';
@Injectable()
export class LocalStorageService implements ReportStorage {
  private readonly root = 'D:/ccpd-storage/development';
  private readonly max = 5368709120;
  private busy = false;
  private async directory(name: 'reports' | 'tmp') {
    if (process.env.STORAGE_DRIVER !== 'local' || process.env.STORAGE_LOCAL_ROOT !== this.root) throw new Error('Storage configuration invalid');
    const path = resolve(this.root, name);
    const info = await lstat(path);
    if (!info.isDirectory() || info.isSymbolicLink() || (await realpath(path)).toLowerCase() !== path.toLowerCase()) throw new Error('Storage directory invalid');
    return path;
  }
  private async target(id: string) {
    if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)) throw new Error('Invalid report ID');
    return join(await this.directory('reports'), id.toLowerCase()+'.xlsx');
  }
  async save(id: string, source: Readable): Promise<number> {
    if (this.busy) throw new Error('Storage busy');
    this.busy = true;
    let temp: string | undefined;
    try {
      const target = await this.target(id);
      const tmp = await this.directory('tmp');
      let used = 0;
      for (const dir of [await this.directory('reports'), tmp]) {
        for (const entry of await readdir(dir)) {
          const info = await lstat(join(dir,entry));
          if (!info.isFile() || info.isSymbolicLink()) throw new Error('Unexpected storage entry');
          used += info.size;
        }
      }
      let bytes = 0;
      const remaining = Math.max(0, this.max-used);
      const limiter = new Transform({transform(chunk, _encoding, callback) {
        bytes += chunk.length;
        if (bytes > remaining) callback(new Error('Storage quota exceeded'));
        else callback(null,chunk);
      }});
      const candidate = join(tmp,randomUUID()+'.part');
      const handle = await open(candidate,'wx');
      temp = candidate;
      await pipeline(source,limiter,handle.createWriteStream());
      if (!bytes) throw new Error('Empty report');
      await link(temp,target);
      return bytes;
    } finally {
      try { if (temp) await unlink(temp); } finally { this.busy = false; }
    }
  }
  async open(id: string): Promise<Readable> {
    const path = await this.target(id);
    const info = await lstat(path);
    if (!info.isFile() || info.isSymbolicLink()) throw new Error('Invalid report file');
    const handle = await open(path,'r');
    return handle.createReadStream();
  }
  async remove(id: string): Promise<void> { await unlink(await this.target(id)); }
}
