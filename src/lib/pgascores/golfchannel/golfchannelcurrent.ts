import {
  NormalizedEvent,
  NormalizedSchedule,
  TourDataEvent,
} from '../types.js';
import { ScheduleData } from './scheduledata.js';
import { EventData } from './eventdata.js';
import { Cache } from '~/utils/cache.js';
import { ConfigService } from '@nestjs/config';
import { GolfChannelArchive } from './golfchannelarchive.js';

/**
 * handle archived legacy golf channel requests.  The Golf Channel no longer
 * provides current schedule and event data, but we've arhicved prior years
 *
 * encapsulate the basic golf channel tour data (schedule and events)
 * in an object. Implements an in-memory cache which will
 * be checked first.  If no cache hit, then we will look
 * to see if we've archived it.
 *
 * @param {String} tour pro tour, PGA is only valid one at this point
 * @param {Number} year year to get schedule and event info
 * @param {Object} pageCache (optional) cache object for pages
 */
export class GolfChannelTourData {
  private baseUrl: string;
  private archive: GolfChannelArchive;

  constructor(
    configService: ConfigService,
    private readonly tour: string,
    private readonly year: number,
    pageCache?: Cache,
  ) {
    if (!pageCache) {
      const defaultCacheMs = 10000;
      console.log(
        'No cache provided, defaulting to ' + defaultCacheMs / 1000 + 's.',
      );

      pageCache = new Cache(defaultCacheMs);
    }

    this.baseUrl = 'https://www.golfchannel.com';
    this.archive = new GolfChannelArchive(configService, tour, year, pageCache);
  }

  public getEventUrl(id: string) {
    //
    // [djb 06/05/2020] Changed in mid 2020 season... prior URL:
    //                  const url = baseUrl + "/tournament/" + id;
    const url = this.baseUrl + '/api/v2/events/' + id + '/leaderboard';
    console.log('GolfChannelCurrent.getEventUrl: ' + url);
    return url;
  }

  public getScheduleUrl() {
    //
    // [djb 04/15/2017] the URL for the golf channel now requires that you put in a year and tournament
    //                  name just to search on other years.  so we just use 2016 and the safeway open
    //                  the old URL didn't require this:
    //                  "http://www.golfchannel.com/tours/" + tour + "/?t=schedule&year=" + year;
    //
    // [djb 04/23/2019] changed URL again. :-(  Previously was this:
    //                  return "http://www.golfchannel.com/tours/" + tour + "/2016/safeway-open/?t=schedule&year=" + year;
    //
    //
    // [djb 09/25/2019] Changed for 2020 season... prior URL:
    //                  return "https://www.golfchannel.com/tours/" + tour + "/" + year + "/schedule";
    //
    // [djb 06/05/2020] Changed in mid 2020 season... prior URL:
    //                  const url = "https://www.golfchannel.com/api/Tour/GetTourEvents/1?year=" + year;

    const url = this.baseUrl + '/api/v2/tours/1/events/' + this.year;
    console.log('GolfChannelCurrent.getScheduleUrl: ' + url);
    return url;
  }

  public getEventDetails(results: any, eventid: number) {
    if (results === null) {
      const str = 'getSchedule() failed!';
      console.log(str);
      return undefined;
    }

    const scheduleData = new ScheduleData(this.tour, this.year);
    const record = scheduleData.findEvent(results, eventid);
    return record;
  }

  /**
   * go get the tournament data
   * check cache, archive, and finally the URL
   */
  public async getEvent(
    eventid: number,
    includeDetails: boolean,
  ): Promise<NormalizedEvent | null> {
    try {
      const results = await this.getSchedule();

      const eventDetails = this.getEventDetails(results, eventid);
      if (!eventDetails) {
        throw new Error(
          'Error retrieving schedule details for event ' + eventid,
        );
      }

      console.log(
        'found id ' + eventDetails.tournament.id + ' for event ' + eventid,
      );

      // look in the archive first, then go to web if necessary
      const archiveData = await this.archive.getEvent(eventid);
      if (!archiveData) {
        const id = this.archive.getEventId(eventid);
        throw new Error(
          `legacy golf channel data not found in archive! (eventid: ${id})`,
        );
      }

      // need to post process golf channel data before
      // returning it
      const eventData = new EventData(includeDetails);
      const records = eventData.normalize(archiveData, eventDetails);
      if (!records) {
        return null;
      }

      return {
        ...records,
      };
    } catch (e: any) {
      console.error(e.message);
      throw e;
    }
  }

  /**
   * check cache, archive, and finally the URL
   */
  public async getSchedule(): Promise<NormalizedSchedule[] | null> {
    const scheduleData = new ScheduleData(this.tour, this.year);

    // look in the archive first, then go to web if necessary
    try {
      const schedule = await this.archive.getSchedule();
      if (!schedule) {
        throw new Error(
          'legacy golf channel schedule data not found in archive!',
        );
      }

      // need to post process golf channel data before
      // returning it
      const records = scheduleData.normalize(schedule);
      return records;
    } catch (e: any) {
      console.error(e.message);
      throw e;
    }
  }

  /**
   * check if we've archived the event previously
   * Promise resolves if true, rejects otherwise
   */
  public isEventArchived(eventid: number) {
    return this.archive.isEventArchived(eventid);
  }

  /**
   * check if we've archived this season already
   * Promise resolves if true, rejects otherwise
   */
  public isScheduleArchived() {
    return this.archive.isScheduleArchived();
  }

  /**
   * deprecated - only support getting the prior archived information
   * go get event from the web and put it in the archive
   */
  public async archiveEvent(/*eventid: number*/) {
    throw new Error(
      'archiving of legacy golf channel event data no longer supported!',
    );
  }

  /**
   * deprecated - only support getting the prior archived information
   * go get schedule from the web and put it in the archive
   */
  public async archiveSchedule() {
    throw new Error(
      'archiving of legacy golf channel schedule data no longer supported!',
    );
  }
}
