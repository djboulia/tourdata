import { ScheduleData } from './scheduledata.js';
import { EventData } from './eventdata.js';
import { JsonStorageS3 as Storage } from '~/utils/jsonstorages3.js';
import { Cache } from '~/utils/cache.js';
import { Config } from '~/utils/config.js';
import { ConfigService } from '@nestjs/config';

/**
 * get prior years Golf Channel data from the archive
 *
 * @param {String} tour pro tour, PGA is only valid one at this point
 * @param {Number} year year to get schedule and event info
 * @param {Object} pageCache (optional) cache object for pages
 */
export class GolfChannelArchive {
  private readonly config: Config;
  private readonly archive: Storage;

  constructor(
    configService: ConfigService,
    private readonly tour: string,
    private readonly year: number,
    private readonly pageCache?: Cache,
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
      this.config.archive.getGolfChannelBucket(),
    );
  }

  public getEventId(eventid: number) {
    // create a unique id we can use for caching and for
    // searching the archives
    const id = this.config.archive.getTourEventId(
      this.year,
      this.tour,
      eventid.toString(),
    );
    return id;
  }

  private getScheduleId() {
    // create a unique id we can use for caching and for
    // searching the archives
    const id = this.config.archive.getTourScheduleId(this.year, this.tour);
    return id;
  }

  /**
   * go get the tournament data
   * check cache, then archive
   *
   * [djb 06/08/2020] stop post processing the archive data
   *                  return the raw info
   */
  public async getEvent(eventid: number) {
    const id = this.getEventId(eventid);

    // check cache first, return that if we have it already
    const cacheData = this.pageCache?.get(id);
    if (cacheData) {
      return cacheData;
    }

    // not cached, go to the archives
    const exists = await this.archive.exists(id).catch((e: Error) => {
      console.log('Error checking archive existence: ' + e);
      return false;
    });

    if (!exists) {
      // no archive found, return null as the result
      const str = 'no archive item found!';
      console.log(str);
      return null;
    }

    console.log('found item in archive!');

    const tournamentData = await this.archive.get(id).catch((e: Error) => {
      console.log('Error fetching from archive: ' + e);
      return null;
    });
    if (tournamentData) {
      // save it in the cache for next time
      this.pageCache?.put(id, tournamentData);
    }

    return tournamentData;
  }

  /**
   * check cache, then archive
   */
  public async getSchedule() {
    const id = this.getScheduleId();

    // check cache first, return that if we have it already
    const tournamentData = this.pageCache?.get(id);
    if (tournamentData) {
      return tournamentData;
    }

    // no cache, go to the archives
    const result = await this.archive.exists(id);
    if (result) {
      console.log('found item in archive!');

      const tournamentData = await this.archive.get(id);
      if (tournamentData) {
        // save it in the cache for next time
        this.pageCache?.put(id, tournamentData);
      }

      return tournamentData;
    }

    // no archive found, return null as the result
    const str = 'no archive item found!';
    console.log(str);
    return null;
  }

  /**
   * store the event info in the archive
   */
  public async putEvent(eventid: number, tournament_data: any) {
    const id = this.getEventId(eventid);
    const eventData = new EventData(true);

    console.log('Archiving event ' + id);

    // go get content from the web and store result
    try {
      await this.archive.put(id, tournament_data);
      console.log('archived event ' + id);

      // need to post process golf channel data before
      // returning it
      return eventData.isValid(tournament_data);
    } catch (e: any) {
      const str = 'archiveEvent: Error! ' + JSON.stringify(e);
      console.log(str);
      throw str;
    }
  }

  /**
   * store the schedule info in the archive
   */
  public async putSchedule(tournament_data: any) {
    const id = this.getScheduleId();
    const scheduleData = new ScheduleData(this.tour, this.year);

    try {
      await this.archive.put(id, tournament_data);
      console.log('stored key ' + id);

      // need to post process golf channel data before
      // returning it
      var records = scheduleData.normalize(tournament_data);
      return records;
    } catch (e: any) {
      const str = 'archiveSchedule: Error! ' + JSON.stringify(e);
      console.error(str);
      throw str;
    }
  }

  /**
   * check if we've archived the event previously
   * resolves to true if it exists, false otherwise
   */
  public async isEventArchived(eventid: number) {
    const id = this.getEventId(eventid);

    // go to the archives next
    try {
      const result = await this.archive.exists(id);
      return result ? true : false;
    } catch (e: any) {
      throw e;
    }
  }

  /**
   * check if we've archived this season already
   * resolves to true if it exists, false otherwise
   */
  public async isScheduleArchived() {
    const id = this.getScheduleId();

    // go to the archives next
    try {
      const result = await this.archive.exists(id);
      return result ? true : false;
    } catch (e: any) {
      throw e;
    }
  }
}
