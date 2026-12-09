import * as ArchiveCache from './archivecache.js';
import { EventData, TournamentGraphData } from '../eventdata.js';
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
export class ArchiveEvent {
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

      this.pageCache = new Cache(defaultCacheMs);
    }

    this.config = new Config(configService);
    this.archive = new Storage(
      this.config.getStorageConfig(),
      this.config.archive.getPGATourBucket(),
    );
  }

  public getId(eventid: string) {
    // create a unique id we can use for caching and for
    // searching the archives
    const id = this.config.archive.getTourEventId(
      this.year,
      this.tour,
      eventid,
    );
    return id;
  }

  /**
   * go get the tournament data check cache, then archive
   */
  public async get(eventid: string): Promise<TournamentGraphData | null> {
    const id = this.getId(eventid);

    return await ArchiveCache.get(id, this.archive, this.pageCache);
  }

  /**
   * store the event info in the archive
   */
  public async put(
    eventid: string,
    tournament_data: TournamentGraphData,
  ): Promise<boolean> {
    const id = this.getId(eventid);
    const eventData = new EventData(true);

    console.log('Archiving event ' + id);

    // go get content from the web and store result
    await this.archive.put(id, tournament_data).catch((e: any) => {
      const str = 'archiveEvent: Error! ' + JSON.stringify(e);
      console.log(str);
      throw e;
    });

    console.log('archived event ' + id);

    // need to post process golf channel data before
    // returning it
    return eventData.isValid(tournament_data);
  }

  /**
   * check if we've archived the event previously
   * resolves to true if it exists, false otherwise
   */
  public async exists(eventid: string) {
    const id = this.getId(eventid);

    return await ArchiveCache.exists(id, this.archive);
  }
}
