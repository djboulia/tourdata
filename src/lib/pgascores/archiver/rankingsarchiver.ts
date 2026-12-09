/**
 * attempt to archive the given year's world rankings
 */

import { PGAWorldRankingsArchive } from '../worldrankingsarchive.js';
import { qlGetRankings } from '../pgatour/graphql/rankingdetails.js';
import { ConfigService } from '@nestjs/config';

const graphRankings = async function (
  tour: string,
  year: number,
  rankingsArchive: PGAWorldRankingsArchive,
) {
  // didn't find it, go get it from the web and store result
  const results = await qlGetRankings(tour, year).catch((e) => {
    console.error('Error:' + e);
    return null;
  });

  if (results) {
    await rankingsArchive.put(results);
    console.log('stored item');
  }
};

export class RankingsArchiver {
  constructor(
    private readonly configService: ConfigService,
    private readonly tour: string,
  ) {}

  public async archive(year: number) {
    var now = new Date();
    console.log(
      'Beginning rankings archive for year ' + year + ' at ' + now.toString(),
    );

    const rankingsArchive = new PGAWorldRankingsArchive(
      this.configService,
      year,
    );

    const result = await rankingsArchive.exists();
    if (result) {
      console.log(
        `No action required.  Ranking exists in archive for year ${year}.`,
      );
      return;
    }

    if (year < 2023) {
      throw new Error('Archiving rankings prior to 2023 no longer supported.');
    }

    console.log(
      'No rankings archive for year ' + year + ', fetching from web.',
    );

    // move to new graph based query for later rankings
    graphRankings(this.tour, year, rankingsArchive);
  }
}
