/**
 *
 *	Get the world rankings from the PGA tour site
 *  Uses cache and archive when available
 *
 **/

import { ConfigService } from '@nestjs/config';
import { Cache } from '~/utils/cache.js';
import { PGAWorldRankingsArchive } from './worldrankingsarchive.js';

import { qlGetRankings } from './pgatour/graphql/rankingdetails.js';
import {
  GraphRankingDetails,
  RankingDetails,
} from './pgatour/rankingdetails.js';
import { TourRanking } from './types.js';

const rankingsCache = new Cache(60 * 60 * 24); // rankings don't change much; keep for 24 hrs

const thisYear = function () {
  return new Date().getFullYear();
};

export class WorldRankingsProvider {
  constructor(private readonly configService: ConfigService) {}

  /**
   *
   * getOldPGARankings
   *
   * Prior to 2023, the rankings data was scraped from pgatour.com.  After they moved
   * to a graphql implementation, the rankings data is now retrieved from the graph
   * We still have old rankings data in the archive, so we keep this for those years
   *
   * returns an array of objects of the form:
   *
   *		[ { "player_id" : "tiger_woods", "rank" : 1, "name" : "Tiger Woods" },
   *		  { "player_id" : "phil_michelson", "rank" : 2, "name" : "Phil Mickelson" },
   *         ...
   *      ];
   *
   **/
  private async getOldPGARankings(year: number): Promise<TourRanking[] | null> {
    // can only retrieve old PGA rankings for years before 2023 from s3 archive
    if (year >= 2023) {
      console.error('getOldPGARankings should not be used for year ' + year);
      return null;
    }

    // check cache first, return that if we have it already
    const cachedRecords = rankingsCache.get(year.toString());
    if (cachedRecords) {
      return cachedRecords;
    }

    console.log('Using PGA rankings *archive* for year ' + year);

    const pgaArchive = new PGAWorldRankingsArchive(this.configService, year);
    const records = await pgaArchive.get();

    // save it in the cache for next time
    rankingsCache.put(year.toString(), records);
    return records;
  }

  private async getGraphData(
    tour: string,
    year: number,
  ): Promise<GraphRankingDetails | null> {
    const graphDataCache = rankingsCache.get(year.toString());
    if (graphDataCache) {
      return graphDataCache;
    }

    if (year >= thisYear()) {
      console.log('Using PGA tour GraphQL site for year ' + year);

      const graphData = await qlGetRankings(tour, year).catch((e) => {
        console.log('graph error for rankings data');
        return null;
      });

      if (!graphData) {
        return null;
      }

      // save it in the cache for next time
      rankingsCache.put(year.toString(), graphData);
      return graphData;
    }

    // not in cache and not current year, go to the archive
    console.log('Using PGA rankings GraphQL *archive* for year ' + year);

    const pgaArchive = new PGAWorldRankingsArchive(this.configService, year);
    const archiveResult = await pgaArchive.get();

    if (!archiveResult) {
      console.log('pgaArchive call failed!');
      return null;
    }

    const graphData: GraphRankingDetails = archiveResult as any;

    // save it in the cache for next time
    rankingsCache.put(year.toString(), graphData);

    return graphData;
  }

  /**
   * For years 2023 and later, we use the graphql approach for getting ranking data
   *
   * When we archive the results to s3, we store the entire graphql result.
   * When we retreive those rankings, we normalize the s3 data into a standard format
   * before retunring.
   */
  private async getGraphPGARankings(
    tour: string,
    year: number,
  ): Promise<TourRanking[] | null> {
    const graphData = await this.getGraphData(tour, year);

    const rankingDetails = new RankingDetails();
    const records = rankingDetails.normalize(graphData);
    return records ?? null;
  }

  /**
   *	get		        : return current world rankings for PGA tour players
   *
   *	@tour			: tour to get rankings for.  currently only supports PGA
   *
   *	@year			: rankings year to return.  if year is in current year, will be the
   *					  latest world rankings for players
   *
   *	@callback 		: will be called back with eventdata as only argument
   *		 			  eventdata : array of ranking data
   */
  public async get(tour: string, year: number): Promise<TourRanking[] | null> {
    if (tour.toLowerCase() != 'pga') {
      console.log('Error: this API currently only supports PGA rankings.');
      return null;
    }

    if (year < 2023) {
      console.log(
        'getting legacy world rankings for tour ' + tour + ' and year ' + year,
      );

      // Legacy archive format for the PGA world rankings was just the
      // player name, rank, and player ID only
      const eventdata = await this.getOldPGARankings(year);

      if (eventdata == null) {
        console.log('PGA Tour call failed!');
      }

      // console.log("rankings: " + JSON.stringify(eventdata));
      return eventdata;
    } else {
      console.log(
        'getting world rankings for tour ' + tour + ' and year ' + year,
      );

      const eventdata = await this.getGraphPGARankings(tour, year);

      if (eventdata == null) {
        console.log('pgatour.com rankings call failed!');
      }
      return eventdata;
    }
  }
}
