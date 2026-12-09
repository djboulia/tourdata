import { RawSeasonGraphData, ScheduleData } from './scheduledata.js';
import { NormalizedSchedule } from '../types.js';
import { ScheduleGraphData, SeasonGraphData } from './scheduleitemdata.js';
import { Cache } from '~/utils/cache.js';
import { ArchiveSchedule } from './archive/archiveschedule.js';
import { qlGetSchedule } from './graphql/schedule.js';
import { qlGetCourseDetails } from './graphql/coursedetails.js';
import { ConfigService } from '@nestjs/config';

type Tournament = {
  id: string;
  tournamentName: string;
  tournaments: ScheduleGraphData[];
};

/**
 * handle current year pga tour schedule requests.  Will check the archive first
 * and then go to the grqph if necessary to retrieve the schedule
 *
 * @param {String} tour pro tour, PGA is only valid one at this point
 * @param {Number} year year to get schedule and event info
 * @param {Object} pageCache (optional) cache object for pages
 */
export class PgaTourSchedule {
  private archiveSchedule: ArchiveSchedule;

  constructor(
    configService: ConfigService,
    private readonly tour: string,
    private readonly year: number,
    private readonly pageCache?: Cache,
  ) {
    if (!pageCache) {
      const defaultCacheMs = 1000 * 60 * 60 * 24; // 1 day cache for schedule
      console.log(
        'No schedule cache provided, defaulting to ' +
          defaultCacheMs / (1000 * 60 * 60) +
          ' hours.',
      );

      pageCache = new Cache(defaultCacheMs);
    }

    this.archiveSchedule = new ArchiveSchedule(
      configService,
      tour,
      year,
      pageCache,
    );
  }

  /**
   * check cache, archive, and finally the graph for the schedule
   */
  public async get(): Promise<NormalizedSchedule[] | null> {
    // look in the archive first, then go to web if necessary
    const scheduleArchive = await this.archiveSchedule.get().catch(() => {
      console.log('no schedule archive item found for year ' + this.year);
      return null;
    });

    if (scheduleArchive) {
      // need to post process data before returning it
      const scheduleData = new ScheduleData(this.tour, this.year);
      const records = scheduleData.normalize(scheduleArchive);
      return records;
    }

    const scheduleData = new ScheduleData(this.tour, this.year);
    console.log('no archive/cache item found, going to graph for schedule');

    const schedule = await this.getLive().catch((e) => {
      throw e;
    });

    const records = scheduleData.normalize(schedule);

    if (records) {
      // if we parsed the data correctly,
      // save it in the cache for next time
      const id = this.archiveSchedule.getId();
      this.pageCache?.put(id, schedule);
    }

    return records;
  }

  // internal helper.  the schedule from the graph doesn't include course details
  // that requires another call for each tour stop in the schedule.  handle that
  private async addCourseDetails(tournaments: SeasonGraphData[]) {
    const results: SeasonGraphData[] = [];

    for (let i = 0; i < tournaments.length; i++) {
      const month = { ...tournaments[i] };
      const resultTournaments = [];

      for (let j = 0; j < month?.tournaments.length; j++) {
        const tournament = { ...month?.tournaments[j] };
        // console.log("tournament:", tournament);

        const id = tournament?.id;
        const courseDetails = await qlGetCourseDetails(id);
        // console.log("courseDetails:", courseDetails.tournamentRecap);

        tournament.tournamentRecap = courseDetails?.tournamentRecap;

        console.log(
          'retrieved tournament details for: ',
          tournament?.tournamentName,
        );
        resultTournaments.push(tournament);
      }

      month.tournaments = resultTournaments;
      results.push(month);
    }

    return results;
  }

  /**
   * go directly to the graph to get the schedule for the given year
   */
  private async getLive(): Promise<RawSeasonGraphData> {
    console.log(
      'going to graph for schedule for year ' +
        this.year +
        ', tour ' +
        this.tour,
    );

    const season = await qlGetSchedule(this.tour, this.year);
    // console.log(season);

    // returned schedule is broken up into completed vs. upcoming lists
    // grab the course details for each tournament

    if (season?.schedule?.completed) {
      const completed = season.schedule.completed;

      season.schedule.completed = await this.addCourseDetails(completed);
      // console.log("results.completed:", completed);
    }
    if (season?.schedule?.upcoming) {
      const upcoming = season.schedule.upcoming;

      season.schedule.upcoming = await this.addCourseDetails(upcoming);
      // console.log("results.upcoming:", upcoming);
    }

    return season;
  }

  /**
   * check if we've archived this season already
   * Promise resolves if true, rejects otherwise
   */
  public async isArchived(): Promise<boolean> {
    return await this.archiveSchedule.exists();
  }

  /**
   * go get schedule from the web and put it in the archive
   */
  public async archive(): Promise<NormalizedSchedule[] | null> {
    const scheduleData = new ScheduleData(this.tour, this.year);

    // go get it from the web and store result
    const seasonSchedule = await this.getLive().catch((e) => {
      console.log(e);
      console.log('Error getting schedule from the web!');
      return undefined;
    });

    if (!seasonSchedule) {
      throw new Error('archiveSchedule failed! Invalid schedule data!');
    }

    // make sure the schedule is valid by parsing it first
    const records = scheduleData.normalize(seasonSchedule);

    if (!records) {
      console.log('archiveSchedule failed! Invalid schedule data!');
      return null;
    }

    const result = await this.archiveSchedule.put(seasonSchedule).catch((e) => {
      throw e;
    });

    return result;
  }
}
