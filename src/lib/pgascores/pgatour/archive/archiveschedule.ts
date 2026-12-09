import * as ArchiveCache from './archivecache.js';
import { ScheduleData } from '../scheduledata.js';
import { Cache } from '~/utils/cache.js';
import { JsonStorageS3 as Storage } from '~/utils/jsonstorages3.js';
import { ConfigService } from '@nestjs/config';
import { Config } from '~/utils/config.js';

/**
 * get prior years data from the archive
 *
 * @param {String} tour pro tour, PGA is only valid one at this point
 * @param {Number} year year to get schedule and event info
 * @param {Object} pageCache (optional) cache object for pages
 */
export class ArchiveSchedule {
  private readonly config: Config;
  private readonly archive: Storage;

  constructor(
    configService: ConfigService,
    private readonly tour: string,
    private readonly year: number,
    private readonly pageCache: Cache,
  ) {
    if (!pageCache) {
      const defaultCacheMs = 10000;
      console.log(
        'No cache provided, defaulting to ' + defaultCacheMs / 1000 + 's.',
      );

      pageCache = new Cache(defaultCacheMs);
    }

    this.config = new Config(configService);
    this.archive = new Storage(
      this.config.getStorageConfig(),
      this.config.archive.getPGATourBucket(),
    );
  }

  public getId() {
    // create a unique id we can use for caching and for
    // searching the archives
    const id = this.config.archive.getTourScheduleId(this.year, this.tour);
    return id;
  }

  /**
   * check cache, then archive
   */
  public async get() {
    const id = this.getId();
    console.log('looking in archive for ' + id);
    return await ArchiveCache.get(id, this.archive, this.pageCache);
  }

  /**
   * store the schedule info in the archive
   */
  public async put(tournament_data: any) {
    const id = this.getId();
    const scheduleData = new ScheduleData(this.tour, this.year);

    // store result
    await this.archive.put(id, tournament_data).catch((e: any) => {
      const str = 'archiveEvent: Error! ' + JSON.stringify(e);
      console.error(str);
      throw e;
    });

    console.log('stored key ' + id);

    // need to post process data before returning it
    var records = scheduleData.normalize(tournament_data);
    return records;
  }

  /**
   * check if we've archived this season already
   * resolves to true if it exists, false otherwise
   */
  public async exists() {
    const id = this.getId();

    return await ArchiveCache.exists(id, this.archive);
  }
}
