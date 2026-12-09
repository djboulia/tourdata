/**
 * attempt to archive the given season by going to the golf channel site
 * for any prior tournaments in the year that have not yet been archived
 */

import { ConfigService } from '@nestjs/config';
import { PgaTourSchedule } from '../pgatour/pgatourschedule.js';
import { PgaTourEvent } from '../pgatour/pgatourevent.js';
import { ScheduleData } from '../pgatour/scheduledata.js';
import { isTournamentComplete } from '~/utils/tournamentdate.js';

const archiveEventIfNecessary = async function (
  eventProvider: any,
  eventid: any,
) {
  const result = await eventProvider.isArchived(eventid).catch((e: any) => {
    throw e;
  });

  if (result) {
    // already in the archive, don't need to do anything
    console.log(`Found entry for event ${eventid}, not archiving!`);
    return false;
  } else {
    return await archiveEvent(eventProvider, eventid);
  }
};

/**
 * update archive regardless of whether it exists
 *
 */
const archiveEvent = async function (eventProvider: any, eventid: any) {
  // not in the archive, go store it
  console.log(`archiving event ${eventid}`);
  const results = await eventProvider.archive(eventid).catch((e: any) => {
    console.error('Error:' + e);
    return undefined;
  });

  return !!results;
};

const archiveSeason = async function (
  tour: string,
  year: number,
  eventProvider: any,
  results: any,
  overwrite: boolean = false,
) {
  const scheduleData = new ScheduleData(tour, year);

  // use schedule to start rolling through the season
  for (let i = 0; i < results.length; i++) {
    const result = results[i];
    const eventid = scheduleData.getEventId(results, i);

    // if the tournament is complete, see if we have it in the archive
    if (isTournamentComplete(result.endDate)) {
      // if we're overwriting, then we don't care if it's already in the archive
      if (overwrite) {
        await archiveEvent(eventProvider, eventid);
      } else {
        await archiveEventIfNecessary(eventProvider, eventid);
      }
    } else {
      console.log(
        'Tournament ' +
          eventid +
          ' has end date ' +
          result.endDate +
          '. Skipping',
      );
    }
  }
};

/**
 * Public interface.
 * Archives a given tour season and its completed events
 *
 * @param {String} tour type of pro tour. PGA is the only tour currently supported
 */
export class SeasonArchiver {
  constructor(
    private readonly configService: ConfigService,
    private readonly tour: string,
  ) {}

  /**
   * Will check to see if the season and events are currently archived.
   * If not, will then make sure the event has already completed and is
   * therefore eligible for archiving.
   *
   * @param {number} year year of the season to archive
   * @param {Boolean} overwrite if true, will overwrite existing events in the archive
   */
  async archive(year: number, overwrite: boolean = false) {
    if (year < 2023) {
      throw new Error('Archiving seasons prior to 2023 no longer supported.');
    }

    // attempt to get the schedule from the archive
    const scheduleProvider = new PgaTourSchedule(
      this.configService,
      this.tour,
      year,
    );
    const eventProvider = new PgaTourEvent(
      this.configService,
      this.tour,
      year,
      scheduleProvider,
    );

    const now = new Date();
    console.log('Beginning season archive at ' + now.toString());

    // we update the schedule in the archive each time we
    // run the season archiver.
    // this will capture any unforeseen schedule changes
    // mid season. this was particularly
    // relevant during the first COVID year where the season
    // changed due to cancellations and reschedules
    const records = await scheduleProvider.archive();
    console.log(
      'updated schedule archive for ' +
        year +
        ' ' +
        records?.length +
        ' events',
    );

    // if the schedule succeeded, then we can archive the season
    if (records) {
      // now parse through the rest of the schedule
      await archiveSeason(this.tour, year, eventProvider, records, overwrite);
    }
  }
}
