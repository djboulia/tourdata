import * as NameUtils from '~/utils/nameutils.js';
import { TourRanking } from '../types.js';

export type GraphRankingDetails = {
  statDetails: {
    rows: Array<{
      rank: number;
      playerName: string;
    }>;
  };
};

/**
 * Format the world rankings data into a normalized format
 *
 * @param graphData The raw graph data containing ranking details
 * @returns An array of normalized ranking records or undefined if no data is found
 */
export class RankingDetails {
  public normalize(
    graphData: GraphRankingDetails | null,
  ): TourRanking[] | undefined {
    const records = [];

    if (!graphData?.statDetails?.rows) {
      console.log('no ranking data found');
      return undefined;
    }

    const rows = graphData?.statDetails?.rows;

    for (const row of rows) {
      const record = {
        rank: row?.rank?.toString(),
        name: row?.playerName,
        player_id: NameUtils.normalize(row?.playerName),
      };

      records.push(record);
    }

    return records;
  }
}
