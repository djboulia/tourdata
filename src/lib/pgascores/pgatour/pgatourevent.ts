import { ScheduleData } from './scheduledata.js';
import { Cache } from '~/utils/cache.js';
import { ArchiveEvent } from './archive/archiveevent.js';
import { EventData, TournamentGraphData } from './eventdata.js';
import { ConfigService } from '@nestjs/config';
import { qlLeaderboard } from './graphql/leaderboard.js';
import { qlGetLeaderboardHoleByHole } from './graphql/leaderboardholebyhole.js';
import {
  NormalizedEvent,
  NormalizedSchedule,
  TourDataEvent,
} from '../types.js';
import { PgaTourSchedule } from './pgatourschedule.js';

/**
 * handle current year pga tour event requests.  Will check the archive first
 * and then go to the grqph if necessary to retrieve the event
 *
 * @param {String} tour pro tour, PGA is only valid one at this point
 * @param {Number} year year to get schedule and event info
 * @param {Object} pageCache (optional) cache object for pages
 */
export class PgaTourEvent {
  private archiveEvent: ArchiveEvent;

  constructor(
    configService: ConfigService,
    private readonly tour: string,
    private readonly year: number,
    private readonly schedule: PgaTourSchedule,
    private readonly pageCache?: Cache,
  ) {
    if (!pageCache) {
      const defaultCacheMs = 10000;
      console.log(
        'No event cache provided, defaulting to ' +
          defaultCacheMs / 1000 +
          's.',
      );

      pageCache = new Cache(defaultCacheMs);
    }
    this.archiveEvent = new ArchiveEvent(configService, tour, year, pageCache);
  }

  private getTournamentOverview(
    tourSchedule: NormalizedSchedule[] | null,
    eventid: string,
  ) {
    if (!tourSchedule) {
      const str = 'getSchedule() failed!';
      console.log(str);
      return undefined;
    }

    const scheduleData = new ScheduleData(this.tour, this.year);
    const tourStop = scheduleData.findEvent(tourSchedule, eventid);

    return tourStop;
  }

  /**
   * check cache, archive, and finally the graph for this event
   */
  public async get(
    eventid: string,
    includeDetails: boolean,
  ): Promise<NormalizedEvent | null> {
    const tourSchedule = await this.schedule.get().catch(() => {
      return null;
    });

    const eventDetails = this.getTournamentOverview(tourSchedule, eventid);
    if (!eventDetails) {
      throw new Error('Error retrieving schedule details for event ' + eventid);
    }

    console.log(
      'found id ' + eventDetails.tournament.id + ' for event ' + eventid,
    );

    const eventData = new EventData(includeDetails);

    // look in the archive first, then go to web if necessary
    const archiveData = await this.archiveEvent.get(eventid).catch(() => {
      return undefined;
    });

    if (archiveData) {
      // need to post process data before returning it
      const records = eventData.normalize(archiveData, eventDetails);
      return records;
    }

    console.log('no archive item found, going to graph for event ' + eventid);
    const liveData = await this.getLive(eventid).catch((e) => {
      throw e;
    });

    // need to post process data before returning it
    const records = eventData.normalize(liveData, eventDetails);

    if (records) {
      // if we parsed the data correctly,
      // save it in the cache for next time
      const id = this.archiveEvent.getId(eventid);
      this.pageCache?.put(id, liveData);
    }
    return records;
  }

  /**
   * go directly to the graph to get the given event
   */
  private async getLive(tournamentId: string) {
    // call the graph to get the leaderboard data
    const results: TournamentGraphData = await qlLeaderboard(tournamentId);
    // console.log(JSON.stringify(results, null, 2));

    const leaderboard = results?.leaderboardV2;
    if (!leaderboard) {
      throw new Error(
        'Leaderboard data not found for tournament ' + tournamentId,
      );
    }

    const rounds = [];

    rounds.push(await qlGetLeaderboardHoleByHole(tournamentId, 1));
    rounds.push(await qlGetLeaderboardHoleByHole(tournamentId, 2));
    rounds.push(await qlGetLeaderboardHoleByHole(tournamentId, 3));
    rounds.push(await qlGetLeaderboardHoleByHole(tournamentId, 4));
    leaderboard.rounds = rounds;

    return results;
  }

  /**
   * check if we've archived the event previously
   * Promise resolves if true, rejects otherwise
   */
  public async isArchived(eventid: string) {
    return await this.archiveEvent.exists(eventid);
  }

  /**
   * go get event from the web and put it in the archive
   */
  public async archive(eventid: string) {
    // go get content from the web and store result
    const tournament_data = await this.getLive(eventid).catch((e) => {
      throw e;
    });

    const eventData = new EventData(false);
    if (!eventData.isValid(tournament_data)) {
      throw new Error('archiveEvent failed: invalid tournament_data found');
    }

    const result = await this.archiveEvent
      .put(eventid, tournament_data)
      .catch((e) => {
        throw e;
      });

    return result;
  }
}
