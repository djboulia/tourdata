import { Cache } from '~/utils/cache.js';
import { GolfChannelTourData } from './golfchannel/golfchannelcurrent.js';
import { ScheduleData } from './golfchannel/scheduledata.js';
import { PgaTourSchedule } from './pgatour/pgatourschedule.js';
import { PgaTourEvent } from './pgatour/pgatourevent.js';
import { EventUtils } from '~/utils/eventutils.js';
import { ConfigService } from '@nestjs/config';
import {
  TourDataSchedule,
  NormalizedEvent,
  NormalizedSchedule,
  TourDataEvent,
} from './types.js';

/**
 * Use one cache provider for all instances of PGA archive
 */
const pgaTourScheduleCache = new Cache(60 * 60 * 24); // 1 day cache for schedule
const pgaTourEventCache = new Cache(60 * 5); // 5 min cache for events
const golfChannelCache = new Cache(60 * 60 * 24 * 30); // archive data doesn't change; keep for 30 days

/**
 * Normalize our tour name to what the tour provider will expect
 *
 * @param {String} tour name of tour, PGA currently the only one accepted
 */
const normalizeTourName = function (tour: string) {
  switch (tour) {
    case 'pga':
      return 'pga-tour';
    // case 'european':
    //     tourname = 'european-tour';
    //     break;
    default:
      console.error('Invalid tour name ' + tour);
      return '';
  }
};

const createEventUrl = function (tour: string, year: number, index?: string) {
  // build the path to get details about this individual tournament
  return '/' + year + '/tour/' + tour + '/event/' + index;
};

const formatScheduleResults = function (
  tour: string,
  year: number,
  normalizedSchedule: NormalizedSchedule[],
): TourDataSchedule[] {
  // normalized schedule data returns a series of records, each representing a
  // tour stop in the season.  Each record has the following fields:
  //
  //  startDate
  //  endDate
  //  purse
  //  winner
  //  major
  //  format
  //  tournament : {
  //    name : tournament name
  //    courses[] : array of courses played in this event
  //    url : golf channel url for this event
  //    tour : tour name
  //    year : event year
  //    id : event id on golf channel site
  //  }
  //

  const schedule = normalizedSchedule.map((tourStop, i): TourDataSchedule => {
    const eventUtils = new EventUtils(tourStop.tournament.name);
    const scheduleData = new ScheduleData(tour, year);
    const eventid = scheduleData.getEventId(normalizedSchedule, i);

    return {
      startDate: new Date(tourStop.startDate),
      endDate: new Date(tourStop.endDate),
      tournament: tourStop.tournament.name,
      link: {
        rel: 'self',
        href: createEventUrl(tour, year, eventid),
      },
      courses: tourStop.tournament.courses,
      format: eventUtils.getFormat(),
      major: eventUtils.isMajor(),
      purse: tourStop.purse,
      winner: tourStop.winner,
    };
  });

  return schedule;
};

/**
 * This module encapsulates the various changes to back end data providers
 * so that there is a consistent API for getting season and event info.
 *
 * I've switched data sources over the years based on data
 * availability.  In the past the pgatour.com web site
 * provided the best data.  But in more recent years,
 * golfchannel.com has been the source of more detailed
 * per hole stroke data.  Furthermore, the sites are not
 * reliable about keeping the old data around, so I've stored
 * the prior years in an object storage archive.  Depending
 * on the year, the source changes, so we figure that out here
 *
 * @param {String} tour which pro tour.  Currently pga is all that's supported
 * @param {Number} year tour year.  note that PGA tour year actually begins
 *                      the year before.  e.g. 2019 began in Sep 2018. You can't
 *                      make this stuff up.
 */

export class TourDataProvider {
  private tourName: string;
  private pgaTourScheduleProvider: PgaTourSchedule;
  private pgaTourEventProvider: PgaTourEvent;
  private golfChannelTourData: GolfChannelTourData;

  constructor(
    configService: ConfigService,
    tour: string,
    private readonly year: number,
  ) {
    this.tourName = normalizeTourName(tour);

    this.pgaTourScheduleProvider = new PgaTourSchedule(
      configService,
      tour,
      year,
      pgaTourScheduleCache,
    );

    this.pgaTourEventProvider = new PgaTourEvent(
      configService,
      tour,
      year,
      this.pgaTourScheduleProvider,
      pgaTourEventCache,
    );

    this.golfChannelTourData = new GolfChannelTourData(
      configService,
      this.tourName,
      this.year,
      golfChannelCache,
    );
  }

  /**
   * [djb 01/07/2024] reverted back to pgatour as the golf channel site
   *                 is no longer providing the data.  We have data prior
   *                 to 2023 with golf channel, so still use that.  For
   *                 2023 and beyond, we use the pgatour site.
   * [djb 06/08/2020] switched over to the golf channel data for all
   *                  prior years. Originally the GC site only had the
   *                  last two years of data.  But it has since added
   *                  prior years, so we just use that for all years.
   *                  I'm leaving this code in here in case I have to revert
   *                  to other data providers in the future.
   */
  private isGolfChannel(): boolean {
    return this.year >= 2013 && this.year < 2023;
  }

  private isPGATour(): boolean {
    return this.year >= 2023;
  }

  /**
   * internal entry point for getting schedule information.  will return all
   * events for the season, including the eventids for each event
   *
   * Use getEvent below to retrieve specific event details.
   *
   * @returns a Promise object
   */
  private async getScheduleFromProvider(): Promise<
    NormalizedSchedule[] | null
  > {
    if (this.isPGATour()) {
      return this.pgaTourScheduleProvider.get();
    }

    if (this.isGolfChannel()) {
      return this.golfChannelTourData.getSchedule();
    }

    throw new Error('No schedule data available for year ' + this.year);
  }

  /**
   * internal entry point for getting event data for a tournament within a season
   *
   * @param {String} eventid  the event id for this tour event
   * @param {Boolean} details true to include per hole scoring details (only
   *                          supported in Golf Channel provider)
   * @returns a Promise object
   */
  private async getEventFromProvider(
    eventid: string,
    includeDetails: boolean,
  ): Promise<NormalizedEvent | null> {
    if (this.isPGATour()) {
      return this.pgaTourEventProvider.get(eventid, includeDetails);
    }

    if (this.isGolfChannel()) {
      return this.golfChannelTourData.getEvent(Number(eventid), includeDetails);
    }

    throw new Error('No event data available for year ' + this.year);
  }

  /**
   * main entry point for getting schedule information.  will return all
   * events for the season, including the eventids for each event
   *
   * Use getEvent below to retrieve specific event details.
   *
   * @returns a Promise object
   */
  public async getSchedule(): Promise<{
    schedule: TourDataSchedule[];
    created_at: Date;
  }> {
    if (!this.tourName) {
      const str = 'Invalid tour name!';
      console.log(str);
      throw new Error(str);
    }

    const results = await this.getScheduleFromProvider();
    if (results === null) {
      const str = 'getSchedule() failed!';
      console.log(str);
      throw new Error(str);
    }

    const records = formatScheduleResults(this.tourName, this.year, results);

    return {
      schedule: records,
      created_at: new Date(),
    };
  }

  /**
   * main entry point for getting event data for a tournament within a season
   *
   * @param {String} eventid  the event id for this tour event
   * @param {Boolean} includeDetails true to include per hole scoring details (only
   *                          supported in Golf Channel provider)
   * @returns a Promise object
   */
  public async getEvent(
    eventid: string,
    includeDetails: boolean,
  ): Promise<TourDataEvent> {
    if (!this.tourName) {
      const str = 'Invalid tour name!';
      console.log(str);
      throw new Error(str);
    }

    console.log(
      `getting tour info for ${this.tourName} ${this.year} eventid ${eventid} includeDetails ${includeDetails}`,
    );

    try {
      const eventdata = await this.getEventFromProvider(
        eventid,
        includeDetails,
      );
      if (eventdata === null) {
        throw new Error('getEvent() failed!');
      }

      const eventUtils = new EventUtils(eventdata.name);
      const format = eventUtils.getFormat();
      const major = eventUtils.isMajor();

      console.log(`format ${format} major ${major}`);
      console.log(`eventdata.name ${JSON.stringify(eventdata.name)}`);

      const tourDataEvent: TourDataEvent = {
        ...eventdata,
        format,
        major,
        created_at: new Date(),
      };

      return tourDataEvent;
    } catch (e: any) {
      console.error(e.message);
      throw e;
    }
  }
}
